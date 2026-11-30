import { describe, expect, it } from "vitest";
import { DEMO_SEED, summarize } from "@/lib/demo/ledger";

describe("prévia", () => {
  it("tira faturamento, lucro e mês anterior do mesmo movimento", () => {
    const summary = summarize(DEMO_SEED);
    expect(summary.atual.revenueCents).toBe(428000);
    expect(summary.atual.profitCents).toBe(361000);
    expect(summary.anterior.revenueCents).toBe(391000);
    expect(summary.aReceberCents).toBe(20000);
    expect(summary.atual.revenueCents).not.toBe(0);
    expect(summary.atual.profitCents).not.toBe(0);
  });

  it("um recebimento novo mexe no faturamento e no lucro juntos", () => {
    const summary = summarize([
      ...DEMO_SEED,
      {
        id: "novo",
        kind: "recebido",
        label: "EXEMPLO — À vista",
        amountCents: 15000,
        materialCents: 0,
        month: "atual",
      },
    ]);
    expect(summary.atual.revenueCents).toBe(443000);
    expect(summary.atual.profitCents).toBe(376000);
  });

  it("fiado entra em a receber e não no faturamento", () => {
    const summary = summarize([
      ...DEMO_SEED,
      {
        id: "deve",
        kind: "fiado",
        label: "EXEMPLO — Fiado",
        amountCents: 5000,
        materialCents: 0,
        month: "atual",
      },
    ]);
    expect(summary.atual.revenueCents).toBe(428000);
    expect(summary.aReceberCents).toBe(25000);
  });
});
