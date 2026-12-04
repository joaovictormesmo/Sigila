export type RateBucket = Map<string, number[]>;

export const PUBLIC_ACTION_WINDOW_MS = 10 * 60 * 1000;

export function takeRateLimit(
  buckets: RateBucket,
  key: string,
  now: number,
  limit: number,
  windowMs: number,
): boolean {
  const recent = (buckets.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 2000) {
    const oldest = buckets.keys().next().value;
    if (oldest) buckets.delete(oldest);
  }
  return true;
}

const buckets: RateBucket = new Map();

/** Limite por IP no processo. Na Vercel cada instância conta à parte; ainda corta um script simples. */
export function allowPublicBookingAction(action: "criar" | "cancelar" | "remarcar", ip: string, now = Date.now()): boolean {
  const limit = action === "criar" ? 20 : 30;
  return takeRateLimit(buckets, `${action}:${ip}`, now, limit, PUBLIC_ACTION_WINDOW_MS);
}

export function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "sem-ip";
  return ip.slice(0, 80);
}
