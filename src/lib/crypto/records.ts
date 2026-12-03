import { asAnamnesis, emptyAnamnesis, type Anamnesis } from "@/lib/anamnesis";
import { decryptJson, hybridDecrypt, type UnlockedVault } from "@/lib/crypto/vault";
import { asPatchTests, type PatchTest } from "@/lib/patch-test";
import { asSignature, type ClientSignature } from "@/lib/signature";

/**
 * O que fica dentro do ciphertext da ficha. O banco não vê estes campos.
 * `email` continua no pacote para fichas antigas. A ficha nova não pede.
 * `notes` é o texto livre (observações). A anamnese estruturada vai em `anamnesis`.
 * O histórico assinado e o teste de contato são opcionais: ficha antiga abre sem eles.
 */
export type SignedAnamnesis = {
  id: string;
  anamnesis: Anamnesis;
  notes: string;
  serviceSlug: string;
  signature: ClientSignature;
};

export type ClientSensitive = {
  name: string;
  phone: string;
  email: string;
  birthdate: string;
  address: string;
  notes: string;
  anamnesis: Anamnesis;
  anamnesisHistory: SignedAnamnesis[];
  patchTests: PatchTest[];
};

export type ContactSnapshot = {
  name: string;
  phone: string;
  email?: string;
  /** Observação que a cliente escreveu no link. Continua dentro do ciphertext. */
  note?: string;
};

export type PhotoMeta = {
  mime: string;
  filename: string;
};

export function emptyClient(): ClientSensitive {
  return {
    name: "",
    phone: "",
    email: "",
    birthdate: "",
    address: "",
    notes: "",
    anamnesis: emptyAnamnesis(),
    anamnesisHistory: [],
    patchTests: [],
  };
}

function asSignedAnamnesis(value: unknown): SignedAnamnesis | null {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  if (!source) return null;
  const id = typeof source.id === "string" ? source.id.trim().slice(0, 80) : "";
  const parsed = asSignature(source.signature);
  if (!id || !parsed) return null;
  return {
    id,
    anamnesis: asAnamnesis(source.anamnesis),
    notes: typeof source.notes === "string" ? source.notes.slice(0, 2000) : "",
    serviceSlug: parsed.serviceSlug || (typeof source.serviceSlug === "string" ? clipSlug(source.serviceSlug) : ""),
    signature: parsed.signature,
  };
}

function clipSlug(value: string): string {
  const slug = value.trim();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 60 ? slug : "";
}

function asHistory(value: unknown): SignedAnamnesis[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const entry = asSignedAnamnesis(item);
    return entry ? [entry] : [];
  });
}

export function asClientSensitive(value: unknown): ClientSensitive {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const text = (key: string) => (typeof source[key] === "string" ? (source[key] as string) : "");
  return {
    name: text("name"),
    phone: text("phone"),
    email: text("email"),
    birthdate: text("birthdate"),
    address: text("address"),
    notes: text("notes"),
    anamnesis: asAnamnesis(source.anamnesis),
    anamnesisHistory: asHistory(source.anamnesisHistory),
    patchTests: asPatchTests(source.patchTests),
  };
}

/**
 * Acrescenta uma anamnese assinada. As anteriores ficam como estavam.
 * A cópia nova não compartilha objeto com o formulário que ainda pode ser editado.
 */
export function appendSignedAnamnesis(client: ClientSensitive, entry: SignedAnamnesis): ClientSensitive {
  const snapshot: SignedAnamnesis = {
    id: entry.id,
    anamnesis: asAnamnesis(entry.anamnesis),
    notes: entry.notes,
    serviceSlug: clipSlug(entry.serviceSlug),
    signature: { ...entry.signature },
  };
  return {
    ...client,
    anamnesis: asAnamnesis(entry.anamnesis),
    anamnesisHistory: [...client.anamnesisHistory, snapshot],
  };
}

export function latestSignedAnamnesis(client: ClientSensitive): SignedAnamnesis | null {
  return client.anamnesisHistory[client.anamnesisHistory.length - 1] ?? null;
}

/** Monta a ficha que vai para o cofre a partir da fila. Sem assinatura válida, a ficha antiga continua abrindo. */
export function vaultFromIntake(input: {
  name: string;
  phone: string;
  notes: string;
  anamnesis: Anamnesis;
  signature: unknown;
  entryId: string;
}): ClientSensitive {
  const base: ClientSensitive = {
    ...emptyClient(),
    name: input.name,
    phone: input.phone,
    notes: input.notes,
    anamnesis: asAnamnesis(input.anamnesis),
  };
  const parsed = asSignature(input.signature);
  if (!parsed) return base;
  return appendSignedAnamnesis(base, {
    id: input.entryId,
    anamnesis: base.anamnesis,
    notes: input.notes,
    serviceSlug: parsed.serviceSlug,
    signature: parsed.signature,
  });
}

export async function openClient(
  aesKey: CryptoKey,
  ciphertextB64: string,
  ivB64: string,
): Promise<ClientSensitive> {
  const value = await decryptJson<unknown>(aesKey, ciphertextB64, ivB64);
  return asClientSensitive(value);
}

export async function openNotes(
  aesKey: CryptoKey,
  ciphertextB64: string | null,
  ivB64: string | null,
): Promise<string> {
  if (!ciphertextB64 || !ivB64) return "";
  const value = await decryptJson<unknown>(aesKey, ciphertextB64, ivB64);
  return typeof value === "string" ? value : "";
}

export async function openContact(
  keys: Pick<UnlockedVault, "aesKey" | "privateKey">,
  row: {
    contact_scheme: "aes" | "hybrid" | null;
    contact_ciphertext: string | null;
    contact_iv: string | null;
    contact_wrapped_key: string | null;
  },
): Promise<ContactSnapshot | null> {
  if (!row.contact_scheme || !row.contact_ciphertext || !row.contact_iv) return null;
  if (row.contact_scheme === "aes") {
    const value = await decryptJson<unknown>(keys.aesKey, row.contact_ciphertext, row.contact_iv);
    return asContact(value);
  }
  if (!row.contact_wrapped_key) return null;
  const value = await hybridDecrypt<unknown>(keys.privateKey, {
    ciphertextB64: row.contact_ciphertext,
    ivB64: row.contact_iv,
    wrappedKeyB64: row.contact_wrapped_key,
  });
  return asContact(value);
}

function asContact(value: unknown): ContactSnapshot {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    name: typeof source.name === "string" ? source.name : "",
    phone: typeof source.phone === "string" ? source.phone : "",
    email: typeof source.email === "string" ? source.email : undefined,
    note: typeof source.note === "string" ? source.note : undefined,
  };
}
