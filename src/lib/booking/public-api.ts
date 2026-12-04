async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as ({ error?: string } & T) | null;
  if (!response.ok) {
    throw new Error(payload?.error || "Não foi possível concluir.");
  }
  return payload as T;
}

export function postPublicBooking(body: {
  slug: string;
  startsAt: string;
  items: Array<{ serviceId: string; variantId: string | null; addonIds: string[] }>;
  ciphertextB64: string;
  ivB64: string;
  wrappedKeyB64: string;
  phoneHash: string;
  givenName: string;
}) {
  return postJson<{ id: string; manage_token: string }>("/api/reservas", body);
}

export function postPublicCancel(body: { slug: string; token: string }) {
  return postJson<{ status: string }>("/api/reservas/cancelar", body);
}

export function postPublicReschedule(body: { slug: string; token: string; startsAt: string }) {
  return postJson<{ starts_at: string }>("/api/reservas/remarcar", body);
}
