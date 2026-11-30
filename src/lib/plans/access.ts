import {
  PLANS,
  TRIAL_WARNING_DAYS,
  type PlanFeatures,
  type PlanId,
} from "@/lib/plans/config";

export type SubscriptionSnapshot = {
  plan: PlanId;
  /** ativo = pagou. trial = período de teste. gratis = teste acabou ou nunca houve Pro. */
  status: "trial" | "ativo" | "gratis";
  trialEndsAt: string | null;
};

export type AccessSnapshot = {
  effectivePlan: PlanId;
  inTrial: boolean;
  /** Dias inteiros que ainda faltam. 0 quando o teste acabou. */
  daysLeft: number | null;
  warning: boolean;
  features: PlanFeatures;
  clientLimit: number | null;
  reminderLimitPerMonth: number | null;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function resolveAccess(subscription: SubscriptionSnapshot, now: Date): AccessSnapshot {
  const trialEnd = subscription.trialEndsAt ? new Date(subscription.trialEndsAt) : null;
  const trialStillOpen = Boolean(trialEnd && trialEnd.getTime() > now.getTime());
  const paid = subscription.status === "ativo" && subscription.plan !== "gratis";
  const inTrial = !paid && subscription.status === "trial" && trialStillOpen;
  const effectivePlan: PlanId = paid ? subscription.plan : inTrial ? "pro" : "gratis";
  const definition = PLANS[effectivePlan];
  const daysLeft =
    inTrial && trialEnd ? Math.max(0, Math.ceil((trialEnd.getTime() - now.getTime()) / MS_PER_DAY)) : null;

  return {
    effectivePlan,
    inTrial,
    daysLeft,
    warning: Boolean(inTrial && daysLeft !== null && daysLeft > 0 && daysLeft <= TRIAL_WARNING_DAYS),
    features: definition.features,
    clientLimit: definition.clientLimit,
    reminderLimitPerMonth: definition.reminderLimitPerMonth,
  };
}

/** Clientes mais antigos cabem no plano. Os que passam do teto ficam só leitura. */
export function clientMode(indexFromOldest: number, limit: number | null): "full" | "readonly" {
  if (limit === null) return "full";
  return indexFromOldest < limit ? "full" : "readonly";
}

export function canCreateClient(existingCount: number, limit: number | null): boolean {
  if (limit === null) return true;
  return existingCount < limit;
}

export function canSendReminder(sentThisMonth: number, limit: number | null): boolean {
  if (limit === null) return true;
  return sentThisMonth < limit;
}

export function trialEndFrom(start: Date, days: number): Date {
  return new Date(start.getTime() + days * MS_PER_DAY);
}
