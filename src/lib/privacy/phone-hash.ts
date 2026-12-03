import { toWhatsAppDigits } from "@/lib/whatsapp/sender";

/**
 * SHA-256 dos dígitos do WhatsApp (com DDI 55 quando o número é nacional).
 * O banco guarda só esse hash na lista de reserva online. O telefone em claro
 * não sai do aparelho da profissional e não entra na página pública.
 */
export function bookingPhoneKey(phone: string): string | null {
  const digits = toWhatsAppDigits(phone);
  if (digits.length < 12 || digits.length > 15) return null;
  return digits;
}

export async function hashBookingPhone(phone: string): Promise<string | null> {
  const key = bookingPhoneKey(phone);
  if (!key) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** A agenda manual não consulta esta lista. O link público consulta. */
export function bookingAllowed(
  channel: "online" | "manual",
  phoneHash: string,
  blockedHashes: readonly string[],
): boolean {
  if (channel === "manual") return true;
  const hash = phoneHash.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(hash)) return false;
  return !blockedHashes.some((item) => item.toLowerCase() === hash);
}
