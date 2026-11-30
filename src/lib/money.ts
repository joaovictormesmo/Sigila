/**
 * Dinheiro fica em centavos (inteiro). R$ 10,50 é 1050.
 * Float soma errado (0.1 + 0.2), e o caixa não pode mentir.
 */

export function formatBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

/** Aceita "50", "50,5", "1.234,56" e "R$ 10,00". Devolve null se não entender. */
export function parseBRLToCents(input: string): number | null {
  const cleaned = input.trim().replace(/\s/g, "").replace(/^R\$/i, "");
  if (!cleaned) return null;

  let normalized = cleaned;
  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");
  if (hasComma && hasDot) {
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      normalized = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = cleaned.replace(/,/g, "");
    }
  } else if (hasComma) {
    normalized = cleaned.replace(",", ".");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [reais, fraction = ""] = normalized.split(".");
  const cents = Number((fraction + "00").slice(0, 2));
  return Number(reais) * 100 + cents;
}
