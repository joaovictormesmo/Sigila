import { asAnamnesis, emptyAnamnesis, type Anamnesis } from "@/lib/anamnesis";
import { decryptJson, hybridDecrypt, type UnlockedVault } from "@/lib/crypto/vault";

/**
 * O que fica dentro do ciphertext da ficha. O banco não vê estes campos.
 * `email` continua no pacote para fichas antigas. A ficha nova não pede.
 * `notes` é o texto livre (observações). A anamnese estruturada vai em `anamnesis`.
 */
export type ClientSensitive = {
  name: string;
  phone: string;
  email: string;
  birthdate: string;
  address: string;
  notes: string;
  anamnesis: Anamnesis;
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
  return { name: "", phone: "", email: "", birthdate: "", address: "", notes: "", anamnesis: emptyAnamnesis() };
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
  };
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
