import { clientGivenName } from "@/lib/booking/given-name";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PHONE_HASH = /^[0-9a-f]{64}$/;
const TOKEN = /^[a-zA-Z0-9_-]{20,128}$/;

export type PublicBookingItem = {
  serviceId: string;
  variantId: string | null;
  addonIds: string[];
};

export type PublicBookingPayload = {
  slug: string;
  startsAt: string;
  items: PublicBookingItem[];
  ciphertextB64: string;
  ivB64: string;
  wrappedKeyB64: string;
  phoneHash: string;
  givenName: string;
};

export type ManagePayload = {
  slug: string;
  token: string;
};

export type ReschedulePayload = ManagePayload & {
  startsAt: string;
};

function record(body: unknown): Record<string, unknown> | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  return body as Record<string, unknown>;
}

function slugOf(value: unknown): string | null {
  if (typeof value !== "string" || value.length < 3 || value.length > 40 || !SLUG.test(value)) return null;
  return value;
}

function tokenOf(value: unknown): string | null {
  if (typeof value !== "string" || !TOKEN.test(value)) return null;
  return value;
}

function instantOf(value: unknown): string | null {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return null;
  return value;
}

function itemsOf(value: unknown): PublicBookingItem[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 6) return null;
  const items: PublicBookingItem[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null;
    const row = entry as Record<string, unknown>;
    if (typeof row.serviceId !== "string" || !UUID.test(row.serviceId)) return null;
    let variantId: string | null = null;
    if (row.variantId != null && row.variantId !== "") {
      if (typeof row.variantId !== "string" || !UUID.test(row.variantId)) return null;
      variantId = row.variantId;
    }
    if (!Array.isArray(row.addonIds) || row.addonIds.length > 8) return null;
    const addonIds: string[] = [];
    for (const addon of row.addonIds) {
      if (typeof addon !== "string" || !UUID.test(addon)) return null;
      addonIds.push(addon);
    }
    items.push({ serviceId: row.serviceId, variantId, addonIds });
  }
  return items;
}

/**
 * O corpo público não escolhe destinatário. `to` e `email` são ignorados.
 * givenName é só o primeiro nome; o servidor corta de novo antes de gravar.
 */
export function parsePublicBookingPayload(body: unknown): PublicBookingPayload | null {
  const value = record(body);
  if (!value) return null;
  const slug = slugOf(value.slug);
  const startsAt = instantOf(value.startsAt);
  const items = itemsOf(value.items);
  if (!slug || !startsAt || !items) return null;
  if (typeof value.ciphertextB64 !== "string" || value.ciphertextB64.length < 8 || value.ciphertextB64.length > 20000) {
    return null;
  }
  if (typeof value.ivB64 !== "string" || value.ivB64.length < 1 || value.ivB64.length > 80) return null;
  if (typeof value.wrappedKeyB64 !== "string" || value.wrappedKeyB64.length < 1 || value.wrappedKeyB64.length > 2000) {
    return null;
  }
  if (typeof value.phoneHash !== "string" || !PHONE_HASH.test(value.phoneHash)) return null;
  const givenName = clientGivenName(typeof value.givenName === "string" ? value.givenName.slice(0, 80) : "") ?? "";
  return {
    slug,
    startsAt,
    items,
    ciphertextB64: value.ciphertextB64,
    ivB64: value.ivB64,
    wrappedKeyB64: value.wrappedKeyB64,
    phoneHash: value.phoneHash,
    givenName,
  };
}

export function parseCancelPayload(body: unknown): ManagePayload | null {
  const value = record(body);
  if (!value) return null;
  const slug = slugOf(value.slug);
  const token = tokenOf(value.token);
  if (!slug || !token) return null;
  return { slug, token };
}

export function parseReschedulePayload(body: unknown): ReschedulePayload | null {
  const base = parseCancelPayload(body);
  const value = record(body);
  if (!base || !value) return null;
  const startsAt = instantOf(value.startsAt);
  if (!startsAt) return null;
  return { ...base, startsAt };
}
