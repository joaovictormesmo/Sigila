import type { PaymentMethod, PaymentStatus } from "@/lib/constants";
import { APP_TIME_ZONE } from "@/lib/constants";
import { calendarDateInMonth, inYearMonth } from "@/lib/time";

/**
 * Contas do negócio.
 *
 * Receita do mês = pagamentos com status "pago" cuja data cai naquele mês
 * no fuso de Brasília.
 * O custo de material entra uma vez por atendimento, mesmo que no futuro
 * exista mais de um pagamento.
 * Fiado pendente é conta a receber: ainda não é receita.
 * Pró-labore não é custo do serviço. Ele só sai do caixa do negócio
 * quando a pessoa transfere para a vida pessoal.
 */

export type PaymentRecord = {
  id: string;
  appointmentId: string | null;
  amountCents: number;
  status: PaymentStatus;
  method: PaymentMethod | null;
  paidAt: string | null;
};

export type AppointmentFinance = {
  id: string;
  serviceId: string | null;
  serviceName: string;
  materialCostCents: number;
};

export type ServiceProfit = {
  serviceId: string | null;
  serviceName: string;
  count: number;
  revenueCents: number;
  materialCents: number;
  profitCents: number;
};

export type PersonalExpenseRecord = {
  amountCents: number;
  dueOn: string;
  paid: boolean;
  paidOn: string | null;
};

export type ProLaboreRecord = {
  amountCents: number;
  transferredOn: string;
};

export function sumRevenue(
  payments: PaymentRecord[],
  year: number,
  month: number,
  timeZone = APP_TIME_ZONE,
): number {
  return payments.reduce((sum, payment) => {
    if (payment.status !== "pago" || !payment.paidAt) return sum;
    if (!inYearMonth(payment.paidAt, year, month, timeZone)) return sum;
    return sum + payment.amountCents;
  }, 0);
}

export function listReceivables(payments: PaymentRecord[]): PaymentRecord[] {
  return payments.filter((payment) => payment.status === "pendente" && payment.method === "fiado");
}

export function receivablesTotal(payments: PaymentRecord[]): number {
  return listReceivables(payments).reduce((sum, payment) => sum + payment.amountCents, 0);
}

export function profitByService(
  appointments: AppointmentFinance[],
  payments: PaymentRecord[],
  year: number,
  month: number,
  timeZone = APP_TIME_ZONE,
): ServiceProfit[] {
  const byId = new Map(appointments.map((appointment) => [appointment.id, appointment]));
  const materialAlreadyCounted = new Set<string>();
  const groups = new Map<string, ServiceProfit>();

  for (const payment of payments) {
    if (payment.status !== "pago" || !payment.paidAt) continue;
    if (!inYearMonth(payment.paidAt, year, month, timeZone)) continue;

    const appointment = payment.appointmentId
      ? byId.get(payment.appointmentId)
      : undefined;
    const key = appointment?.serviceId ?? "sem-servico";
    const group = groups.get(key) ?? {
      serviceId: appointment?.serviceId ?? null,
      serviceName: appointment?.serviceName ?? "Sem serviço",
      count: 0,
      revenueCents: 0,
      materialCents: 0,
      profitCents: 0,
    };

    group.revenueCents += payment.amountCents;
    if (appointment && !materialAlreadyCounted.has(appointment.id)) {
      materialAlreadyCounted.add(appointment.id);
      group.materialCents += appointment.materialCostCents;
      group.count += 1;
    }
    group.profitCents = group.revenueCents - group.materialCents;
    groups.set(key, group);
  }

  return [...groups.values()].sort((a, b) => b.profitCents - a.profitCents);
}

export function materialCostForMonth(
  appointments: AppointmentFinance[],
  payments: PaymentRecord[],
  year: number,
  month: number,
  timeZone = APP_TIME_ZONE,
): number {
  return profitByService(appointments, payments, year, month, timeZone).reduce(
    (sum, group) => sum + group.materialCents,
    0,
  );
}

export function sumProLabore(rows: ProLaboreRecord[], year: number, month: number): number {
  return rows
    .filter((row) => calendarDateInMonth(row.transferredOn, year, month))
    .reduce((sum, row) => sum + row.amountCents, 0);
}

/** Caixa do mês depois de material e da transferência para a pessoa. */
export function businessCash(input: {
  revenueCents: number;
  materialCents: number;
  proLaboreCents: number;
}): number {
  return input.revenueCents - input.materialCents - input.proLaboreCents;
}

export function personalSummary(input: {
  proLabore: ProLaboreRecord[];
  expenses: PersonalExpenseRecord[];
  year: number;
  month: number;
  goalTargetCents: number;
}) {
  const incomeCents = sumProLabore(input.proLabore, input.year, input.month);
  const bills = input.expenses.filter((expense) =>
    calendarDateInMonth(expense.dueOn, input.year, input.month),
  );
  const billsCents = bills.reduce((sum, expense) => sum + expense.amountCents, 0);
  const openBillsCents = bills
    .filter((expense) => !expense.paid)
    .reduce((sum, expense) => sum + expense.amountCents, 0);
  const paidExpensesCents = input.expenses
    .filter(
      (expense) =>
        expense.paid &&
        expense.paidOn !== null &&
        calendarDateInMonth(expense.paidOn, input.year, input.month),
    )
    .reduce((sum, expense) => sum + expense.amountCents, 0);
  const balanceCents = incomeCents - paidExpensesCents;
  const savedCents = Math.max(0, balanceCents);
  const goalRatio = input.goalTargetCents === 0 ? 0 : savedCents / input.goalTargetCents;
  return {
    incomeCents,
    billsCents,
    openBillsCents,
    paidExpensesCents,
    balanceCents,
    savedCents,
    goalTargetCents: input.goalTargetCents,
    goalRatio,
    goalRemainingCents: Math.max(0, input.goalTargetCents - savedCents),
  };
}
