/**
 * Primeiro nome para o aviso por e-mail.
 * A mesma regra está em public.booking_given_name (migração de avisos).
 * Telefone, sobrenome e o restante do contato não passam por aqui.
 */
const GIVEN_NAME = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]{1,39}$/;

export function clientGivenName(raw: string | null | undefined): string | null {
  const flat = (raw ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
  const token = flat.split(" ")[0] ?? "";
  if (!GIVEN_NAME.test(token)) return null;
  return token;
}
