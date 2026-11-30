/**
 * Preços e limites do Sigila. É este o arquivo para mudar valor ou duração do teste.
 * Valores em centavos. R$ 39,90 = 3990.
 *
 * A migração SQL também grava 14 dias como rede de segurança no gatilho.
 * Se mudar TRIAL_DAYS, atualize o intervalo em
 * supabase/migrations/20261130180000_subscriptions.sql (função e gatilho).
 */

export const TRIAL_DAYS = 14;
export const TRIAL_WARNING_DAYS = 3;

export type PlanId = "gratis" | "pro" | "studio";
export type BillingPeriod = "mensal" | "anual";

export type PlanFeatures = {
  agenda: boolean;
  booking: boolean;
  fichas: boolean;
  recebimentos: boolean;
  financeiro: boolean;
  pessoal: boolean;
  whatsapp: boolean;
};

export type PlanDefinition = {
  id: PlanId;
  name: string;
  summary: string;
  monthlyCents: number;
  /** Preço mensal equivalente quando a pessoa paga o ano. */
  annualPerMonthCents: number;
  annualCents: number;
  /** null = sem teto. */
  clientLimit: number | null;
  reminderLimitPerMonth: number | null;
  seats: number;
  comingSoon: boolean;
  features: PlanFeatures;
};

const ALL_FEATURES: PlanFeatures = {
  agenda: true,
  booking: true,
  fichas: true,
  recebimentos: true,
  financeiro: true,
  pessoal: true,
  whatsapp: true,
};

export const PLANS: Record<PlanId, PlanDefinition> = {
  gratis: {
    id: "gratis",
    name: "Grátis",
    summary: "Agenda e link de marcação para começar.",
    monthlyCents: 0,
    annualPerMonthCents: 0,
    annualCents: 0,
    clientLimit: 30,
    reminderLimitPerMonth: 50,
    seats: 1,
    comingSoon: false,
    features: {
      agenda: true,
      booking: true,
      fichas: false,
      recebimentos: false,
      financeiro: false,
      pessoal: false,
      whatsapp: false,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    summary: "Fichas em sigilo, caixa e WhatsApp.",
    monthlyCents: 3990,
    annualPerMonthCents: 2990,
    annualCents: 35880,
    clientLimit: null,
    reminderLimitPerMonth: null,
    seats: 1,
    comingSoon: false,
    features: ALL_FEATURES,
  },
  studio: {
    id: "studio",
    name: "Studio",
    summary: "O Pro para até 3 profissionais.",
    monthlyCents: 7990,
    annualPerMonthCents: 5990,
    annualCents: 71880,
    clientLimit: null,
    reminderLimitPerMonth: null,
    seats: 3,
    comingSoon: true,
    features: ALL_FEATURES,
  },
};

export const PLAN_ORDER: PlanId[] = ["gratis", "pro", "studio"];

export function priceFor(plan: PlanDefinition, period: BillingPeriod): number {
  if (period === "anual") return plan.annualCents;
  return plan.monthlyCents;
}

export function monthlyEquivalent(plan: PlanDefinition, period: BillingPeriod): number {
  if (period === "anual") return plan.annualPerMonthCents;
  return plan.monthlyCents;
}

/** Quanto o anual economiza em relação a doze meses cheios. null se o plano é grátis. */
export function annualSavingsPercent(plan: PlanDefinition): number | null {
  if (plan.monthlyCents <= 0 || plan.annualCents <= 0) return null;
  const fullYear = plan.monthlyCents * 12;
  return Math.round((1 - plan.annualCents / fullYear) * 100);
}
