/**
 * Contas do checkout no atendimento.
 * Tudo em centavos, sem float. O resultado vira linhas de payments (caixa do
 * negócio). Não há despesa pessoal aqui.
 */

export type CashMethod = "pix" | "cartao" | "dinheiro" | "fiado";
export type CashStatus = "pago" | "pendente" | "cancelado";

export type CashPayment = {
  status: string;
  method: string | null;
  amountCents: number;
};

export type CashLine = {
  amountCents: number;
  method: CashMethod;
  status: "pago" | "pendente";
  note: string | null;
};

export type Settlement = {
  status: string;
  checkedOutAt: string | null;
  payments: CashPayment[];
};

export type Quote =
  | { ok: true; subtotalCents: number; discountCents: number; totalCents: number }
  | { ok: false; reason: string };

export type LinesResult = { ok: true; lines: CashLine[] } | { ok: false; reason: string };

export type PlanResult = { ok: true; recorded: CashLine[] } | { ok: false; reason: "ja_recebido" | "checkout_invalido" };

const METHODS: readonly CashMethod[] = ["pix", "cartao", "dinheiro", "fiado"];

export function isScheduledStatus(status: string): boolean {
  return status === "agendado" || status === "confirmado";
}

/** Pendente sem forma de pagamento: o placeholder criado junto com o horário. */
export function isPlaceholderPayment(payment: { status: string; method: string | null }): boolean {
  return payment.status === "pendente" && payment.method == null;
}

export function canCheckout(settlement: Settlement): boolean {
  if (settlement.checkedOutAt) return false;
  if (!isScheduledStatus(settlement.status) && settlement.status !== "concluido") return false;
  return !settlement.payments.some(
    (payment) => payment.status !== "cancelado" && !isPlaceholderPayment(payment),
  );
}

export function chargedCents(payments: CashPayment[]): number {
  return payments.reduce((sum, payment) => {
    if (payment.status === "cancelado") return sum;
    return sum + payment.amountCents;
  }, 0);
}

export function paymentSummaryLabel(payments: CashPayment[]): string | null {
  const live = payments.filter((payment) => payment.status !== "cancelado" && !isPlaceholderPayment(payment));
  if (live.length === 0) return null;
  const paid = live.filter((payment) => payment.status === "pago");
  const fiado = live.filter((payment) => payment.method === "fiado" && payment.status === "pendente");
  if (paid.length > 0 && fiado.length > 0) return "Parcial + fiado";
  if (fiado.length === live.length) return "Fiado (a receber)";
  if (paid.length === 1 && live.length === 1) {
    if (paid[0]?.method === "pix") return "Pago no Pix";
    if (paid[0]?.method === "cartao") return "Pago no cartão";
    if (paid[0]?.method === "dinheiro") return "Pago em dinheiro";
  }
  if (paid.length > 0) return "Pago";
  return null;
}

export function quoteCheckout(input: {
  baseCents: number;
  extraCents: number;
  discountMode: "none" | "reais" | "percent";
  discountCents?: number;
  discountPercent?: number;
}): Quote {
  if (!Number.isInteger(input.baseCents) || input.baseCents < 0) {
    return { ok: false, reason: "valor_invalido" };
  }
  if (!Number.isInteger(input.extraCents) || input.extraCents < 0) {
    return { ok: false, reason: "extra_invalido" };
  }
  const subtotalCents = input.baseCents + input.extraCents;
  let discountCents = 0;
  if (input.discountMode === "reais") {
    const amount = input.discountCents ?? -1;
    if (!Number.isInteger(amount) || amount < 0) return { ok: false, reason: "desconto_invalido" };
    if (amount > subtotalCents) return { ok: false, reason: "desconto_invalido" };
    discountCents = amount;
  } else if (input.discountMode === "percent") {
    const percent = input.discountPercent ?? -1;
    if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
      return { ok: false, reason: "percentual_invalido" };
    }
    discountCents = Math.round((subtotalCents * percent) / 100);
  }
  return {
    ok: true,
    subtotalCents,
    discountCents,
    totalCents: subtotalCents - discountCents,
  };
}

export function paymentLines(input: {
  totalCents: number;
  choice: CashMethod | "parcial";
  partialMethod?: Exclude<CashMethod, "fiado">;
  receivedCents?: number;
  note: string | null;
}): LinesResult {
  if (!Number.isInteger(input.totalCents) || input.totalCents < 0) {
    return { ok: false, reason: "valor_invalido" };
  }
  const note = cleanNote(input.note);
  if (input.choice === "parcial") {
    const method = input.partialMethod;
    const received = input.receivedCents ?? 0;
    if (!method) return { ok: false, reason: "parcial_invalido" };
    if (!Number.isInteger(received) || received <= 0 || received >= input.totalCents) {
      return { ok: false, reason: "parcial_invalido" };
    }
    return {
      ok: true,
      lines: [
        { amountCents: received, method, status: "pago", note },
        { amountCents: input.totalCents - received, method: "fiado", status: "pendente", note },
      ],
    };
  }
  if (input.choice === "fiado") {
    if (input.totalCents <= 0) return { ok: false, reason: "fiado_zerado" };
    return { ok: true, lines: [{ amountCents: input.totalCents, method: "fiado", status: "pendente", note }] };
  }
  return { ok: true, lines: [{ amountCents: input.totalCents, method: input.choice, status: "pago", note }] };
}

/** Segunda chamada com o resultado da primeira não lança de novo. O placeholder sai. */
export function planCheckout(settlement: Settlement, lines: CashLine[]): PlanResult {
  if (!canCheckout(settlement)) return { ok: false, reason: "ja_recebido" };
  if (!validLines(lines)) return { ok: false, reason: "checkout_invalido" };
  return { ok: true, recorded: lines.map((line) => ({ ...line })) };
}

export function checkoutSpeech(label: string): string {
  if (label === "Pago no Pix") return "recebido no Pix";
  if (label === "Pago no cartão") return "recebido no cartão";
  if (label === "Pago em dinheiro") return "recebido em dinheiro";
  if (label === "Fiado (a receber)") return "combinado para receber depois";
  if (label === "Parcial + fiado") return "parte recebida agora e o restante combinado para depois";
  return label.toLocaleLowerCase("pt-BR");
}

function cleanNote(note: string | null): string | null {
  const trimmed = note?.trim() ?? "";
  if (!trimmed) return null;
  return trimmed.slice(0, 160);
}

function validLines(lines: CashLine[]): boolean {
  if (lines.length < 1 || lines.length > 2) return false;
  let paid = 0;
  let fiado = 0;
  for (const line of lines) {
    if (!Number.isInteger(line.amountCents) || line.amountCents < 0) return false;
    if (!METHODS.includes(line.method)) return false;
    if (line.method === "fiado") {
      if (line.status !== "pendente" || line.amountCents <= 0) return false;
      fiado += 1;
    } else if (line.status !== "pago") {
      return false;
    } else {
      paid += 1;
    }
    if (line.note && line.note.length > 160) return false;
  }
  if (lines.length === 1) return paid + fiado === 1;
  return paid === 1 && fiado === 1;
}
