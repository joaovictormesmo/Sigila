/** URL pública do site. Em produção, use a da Vercel em NEXT_PUBLIC_APP_URL. */
export function siteUrl(): string {
  const value = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!value) return "https://sigila.vercel.app";
  return value.replace(/\/$/, "");
}
