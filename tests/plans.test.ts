import { describe, expect, it } from "vitest";
import { canCreateClient, canSendReminder, clientMode, resolveAccess, trialEndFrom } from "@/lib/plans/access";
import { PLANS, TRIAL_DAYS, annualSavingsPercent } from "@/lib/plans/config";

const day = 24 * 60 * 60 * 1000;

describe("planos", () => {
  it("guarda o anual como doze vezes o mensal com desconto", () => {
    expect(PLANS.pro.annualCents).toBe(PLANS.pro.annualPerMonthCents * 12);
    expect(PLANS.studio.annualCents).toBe(PLANS.studio.annualPerMonthCents * 12);
    expect(PLANS.pro.annualPerMonthCents).toBeLessThan(PLANS.pro.monthlyCents);
    expect(annualSavingsPercent(PLANS.pro)).toBe(25);
    expect(annualSavingsPercent(PLANS.gratis)).toBeNull();
    expect(PLANS.studio.comingSoon).toBe(true);
  });

  it("trata o teste como Pro e devolve ao Grátis quando acaba", () => {
    const now = new Date("2026-11-30T15:00:00.000Z");
    const during = resolveAccess(
      { plan: "gratis", status: "trial", trialEndsAt: new Date(now.getTime() + 10 * day).toISOString() },
      now,
    );
    expect(during.effectivePlan).toBe("pro");
    expect(during.inTrial).toBe(true);
    expect(during.features.fichas).toBe(true);
    expect(during.daysLeft).toBe(10);

    const ended = resolveAccess(
      { plan: "gratis", status: "trial", trialEndsAt: new Date(now.getTime() - day).toISOString() },
      now,
    );
    expect(ended.effectivePlan).toBe("gratis");
    expect(ended.inTrial).toBe(false);
    expect(ended.features.financeiro).toBe(false);
    expect(ended.clientLimit).toBe(30);
  });

  it("avisa quando faltam 3 dias ou menos", () => {
    const now = new Date("2026-11-30T15:00:00.000Z");
    const soon = resolveAccess(
      { plan: "gratis", status: "trial", trialEndsAt: new Date(now.getTime() + 3 * day).toISOString() },
      now,
    );
    const early = resolveAccess(
      { plan: "gratis", status: "trial", trialEndsAt: new Date(now.getTime() + 4 * day).toISOString() },
      now,
    );
    expect(soon.warning).toBe(true);
    expect(early.warning).toBe(false);
  });

  it("mantém o Pro pago mesmo depois do fim do teste", () => {
    const now = new Date("2026-11-30T15:00:00.000Z");
    const access = resolveAccess(
      { plan: "pro", status: "ativo", trialEndsAt: new Date(now.getTime() - day).toISOString() },
      now,
    );
    expect(access.effectivePlan).toBe("pro");
    expect(access.inTrial).toBe(false);
  });

  it("deixa só leitura o que passa do teto de clientes e de lembretes", () => {
    expect(clientMode(29, 30)).toBe("full");
    expect(clientMode(30, 30)).toBe("readonly");
    expect(clientMode(100, null)).toBe("full");
    expect(canCreateClient(30, 30)).toBe(false);
    expect(canCreateClient(30, null)).toBe(true);
    expect(canSendReminder(49, 50)).toBe(true);
    expect(canSendReminder(50, 50)).toBe(false);
    expect(canSendReminder(500, null)).toBe(true);
  });

  it("calcula o fim do teste a partir da duração configurada", () => {
    const start = new Date("2026-11-01T12:00:00.000Z");
    expect(trialEndFrom(start, TRIAL_DAYS).toISOString()).toBe("2026-11-15T12:00:00.000Z");
  });
});
