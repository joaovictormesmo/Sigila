import { describe, expect, it } from "vitest";
import {
  businessCash,
  listReceivables,
  materialCostForMonth,
  personalSummary,
  profitByService,
  receivablesTotal,
  sumRevenue,
} from "@/lib/finance/calc";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { zonedWallTimeToUtc } from "@/lib/time";
import type { AppointmentFinance, PaymentRecord } from "@/lib/finance/calc";

const appointments: AppointmentFinance[] = [
  { id: "a", serviceId: "manicure", serviceName: "Manicure", materialCostCents: 800 },
  { id: "b", serviceId: "escova", serviceName: "Escova", materialCostCents: 1500 },
  { id: "c", serviceId: "manicure", serviceName: "Manicure", materialCostCents: 800 },
];

const payments: PaymentRecord[] = [
  {
    id: "p1",
    appointmentId: "a",
    amountCents: 5000,
    status: "pago",
    method: "pix",
    paidAt: "2026-11-05T15:00:00.000Z",
  },
  {
    id: "p2",
    appointmentId: "b",
    amountCents: 12000,
    status: "pendente",
    method: "fiado",
    paidAt: null,
  },
  {
    id: "p3",
    appointmentId: "c",
    amountCents: 5000,
    status: "pago",
    method: "dinheiro",
    // 30 de outubro em Brasília (01:00 UTC do dia 31 ainda é outubro? )
    // 2026-11-01T01:00:00Z = 31/10 22:00 em São Paulo. Não entra em novembro.
    paidAt: "2026-11-01T01:00:00.000Z",
  },
  {
    id: "p4",
    appointmentId: "a",
    amountCents: 1000,
    status: "pago",
    method: "pix",
    // 2026-12-01T02:00:00Z = 30/11 23:00 em São Paulo. Entra em novembro.
    paidAt: "2026-12-01T02:00:00.000Z",
  },
];

describe("dinheiro", () => {
  it("entende real brasileiro", () => {
    expect(parseBRLToCents("50")).toBe(5000);
    expect(parseBRLToCents("50,5")).toBe(5050);
    expect(parseBRLToCents("1.234,56")).toBe(123456);
    expect(parseBRLToCents("R$ 10,00")).toBe(1000);
    expect(parseBRLToCents("abc")).toBeNull();
    expect(formatBRL(1050)).toMatch(/R\$\s?10,50/);
  });

  it("trata meio-dia em São Paulo como 15:00 UTC", () => {
    expect(zonedWallTimeToUtc("2026-11-05", "12:00").toISOString()).toBe(
      "2026-11-05T15:00:00.000Z",
    );
  });
});

describe("financeiro do negócio", () => {
  it("soma só o que foi pago dentro do mês no fuso de Brasília", () => {
    expect(sumRevenue(payments, 2026, 11)).toBe(6000);
    expect(sumRevenue(payments, 2026, 10)).toBe(5000);
  });

  it("fiado pendente é conta a receber e não é receita", () => {
    expect(receivablesTotal(payments)).toBe(12000);
    expect(listReceivables(payments).map((item) => item.id)).toEqual(["p2"]);
    expect(sumRevenue(payments, 2026, 11)).not.toBe(18000);
  });

  it("desconta o material uma vez e calcula o lucro por serviço", () => {
    const rows = profitByService(appointments, payments, 2026, 11);
    const manicure = rows.find((row) => row.serviceName === "Manicure");
    expect(manicure).toMatchObject({
      revenueCents: 6000,
      materialCents: 800,
      profitCents: 5200,
      count: 1,
    });
    expect(materialCostForMonth(appointments, payments, 2026, 11)).toBe(800);
  });

  it("tira o pró-labore do caixa, sem misturar com o lucro do serviço", () => {
    const revenue = sumRevenue(payments, 2026, 11);
    const material = materialCostForMonth(appointments, payments, 2026, 11);
    expect(businessCash({ revenueCents: revenue, materialCents: material, proLaboreCents: 3000 })).toBe(
      2200,
    );
  });
});

describe("financeiro pessoal", () => {
  it("compara o que entrou, o que foi pago e a meta de guardar", () => {
    const summary = personalSummary({
      year: 2026,
      month: 11,
      goalTargetCents: 20000,
      proLabore: [
        { amountCents: 30000, transferredOn: "2026-11-10" },
        { amountCents: 9999, transferredOn: "2026-10-10" },
      ],
      expenses: [
        { amountCents: 8000, dueOn: "2026-11-05", paid: true, paidOn: "2026-11-05" },
        { amountCents: 2500, dueOn: "2026-11-20", paid: false, paidOn: null },
        { amountCents: 1000, dueOn: "2026-10-01", paid: true, paidOn: "2026-11-02" },
      ],
    });

    expect(summary.incomeCents).toBe(30000);
    expect(summary.billsCents).toBe(10500);
    expect(summary.openBillsCents).toBe(2500);
    expect(summary.paidExpensesCents).toBe(9000);
    expect(summary.balanceCents).toBe(21000);
    expect(summary.goalRemainingCents).toBe(0);
    expect(summary.goalRatio).toBeGreaterThan(1);
  });
});
