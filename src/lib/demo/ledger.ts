/**
 * Números da prévia. Faturamento, lucro e a barra "Este mês" leem daqui.
 * Nada disto é gravado e nada disto é de uma cliente real.
 */

export type DemoKind = "recebido" | "fiado";

export type DemoEntry = {
  id: string;
  kind: DemoKind;
  label: string;
  amountCents: number;
  materialCents: number;
  month: "atual" | "anterior";
};

export type DemoAppointment = {
  id: string;
  time: string;
  title: string;
  detail: string;
};

export const DEMO_APPOINTMENTS: DemoAppointment[] = [
  { id: "manha", time: "09:00", title: "Retorno", detail: "60 min · em dia" },
  { id: "tarde", time: "14:00", title: "Horário pelo link", detail: "nome cifrado até abrir o cofre" },
  { id: "noite", time: "18:30", title: "Fechar o caixa", detail: "R$ 280,00 recebidos" },
];

export const DEMO_SEED: DemoEntry[] = [
  { id: "cor", kind: "recebido", label: "Pacote de coloração", amountCents: 180000, materialCents: 30000, month: "atual" },
  { id: "escova", kind: "recebido", label: "Escova e corte", amountCents: 120000, materialCents: 20000, month: "atual" },
  { id: "mao", kind: "recebido", label: "Manicure", amountCents: 80000, materialCents: 10000, month: "atual" },
  { id: "sob", kind: "recebido", label: "Design de sobrancelha", amountCents: 48000, materialCents: 7000, month: "atual" },
  { id: "ant-1", kind: "recebido", label: "Mês anterior", amountCents: 220000, materialCents: 0, month: "anterior" },
  { id: "ant-2", kind: "recebido", label: "Mês anterior", amountCents: 171000, materialCents: 0, month: "anterior" },
  { id: "fiado-1", kind: "fiado", label: "Cliente da escova", amountCents: 12000, materialCents: 0, month: "atual" },
  { id: "fiado-2", kind: "fiado", label: "Pacote de 4 sessões", amountCents: 8000, materialCents: 0, month: "atual" },
];

export type MonthMoney = {
  revenueCents: number;
  materialCents: number;
  profitCents: number;
};

export type DemoSummary = {
  atual: MonthMoney;
  anterior: MonthMoney;
  aReceberCents: number;
};

function monthMoney(entries: DemoEntry[], month: DemoEntry["month"]): MonthMoney {
  const paid = entries.filter((entry) => entry.month === month && entry.kind === "recebido");
  const revenueCents = paid.reduce((sum, entry) => sum + entry.amountCents, 0);
  const materialCents = paid.reduce((sum, entry) => sum + entry.materialCents, 0);
  return { revenueCents, materialCents, profitCents: revenueCents - materialCents };
}

export function summarize(entries: DemoEntry[]): DemoSummary {
  const aReceberCents = entries
    .filter((entry) => entry.kind === "fiado")
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  return {
    atual: monthMoney(entries, "atual"),
    anterior: monthMoney(entries, "anterior"),
    aReceberCents,
  };
}

export function receivables(entries: DemoEntry[]): DemoEntry[] {
  return entries.filter((entry) => entry.kind === "fiado");
}

let sequence = 0;

export function nextDemoId(): string {
  sequence += 1;
  return `novo-${sequence}`;
}
