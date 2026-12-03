"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { easeOut } from "@/components/motion/ease";
import { WaitlistForm } from "@/components/pricing/waitlist-form";
import {
  PLAN_ORDER,
  PLANS,
  TRIAL_DAYS,
  annualSavingsPercent,
  monthlyEquivalent,
  priceFor,
  type BillingPeriod,
  type PlanId,
} from "@/lib/plans/config";
import { formatBRL } from "@/lib/money";

const FEATURE_LINES: Record<PlanId, string[]> = {
  gratis: ["Agenda e link de marcação", "Até 30 clientes", "50 lembretes por mês", "Sem ficha completa nem caixa"],
  pro: ["Tudo do Grátis, sem teto", "Fichas e fotos cifradas", "Recebimentos, fiado e finanças", "WhatsApp"],
  studio: ["Tudo do Pro", "Até 3 profissionais", "Mesmo cofre por enquanto", "Multi-profissional em breve"],
};

export function PricingTable() {
  const [period, setPeriod] = useState<BillingPeriod>("mensal");
  const reduce = useReducedMotion();

  return (
    <div>
      <div className="mb-8 flex justify-center">
        <div
          role="group"
          aria-label="Período de cobrança"
          className="segmented inline-flex rounded-full border border-border p-1"
        >
          {(["mensal", "anual"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={period === item}
              className={`min-h-11 rounded-full px-4 text-base font-semibold transition-colors duration-200 ${
                period === item ? "bg-primary text-on-primary" : "text-text-secondary hover:text-text-primary"
              }`}
              onClick={() => setPeriod(item)}
            >
              {item === "mensal" ? "Mensal" : "Anual"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id];
          const equivalent = monthlyEquivalent(plan, period);
          const savings = annualSavingsPercent(plan);
          const featured = id === "pro";
          return (
            <article
              key={id}
              className={`grid content-start gap-3 rounded-3xl p-5 ${
                featured ? "copper-glass-card" : "border border-border bg-surface"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-sans text-xl font-semibold tracking-tight">{plan.name}</h3>
                {featured ? (
                  <span className="rounded-full bg-primary px-2.5 py-1 text-sm font-semibold text-on-primary">
                    {TRIAL_DAYS} dias grátis
                  </span>
                ) : plan.comingSoon ? (
                  <span className="text-sm uppercase tracking-wide text-text-faint">Em breve</span>
                ) : null}
              </div>
              <p className="text-base leading-7 text-text-secondary">{plan.summary}</p>
              <p className="font-sans text-3xl font-bold tracking-tight">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={`${id}-${period}`}
                    className="inline-block"
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: reduce ? 0 : 0.28, ease: easeOut }}
                  >
                    {formatBRL(equivalent)}
                  </motion.span>
                </AnimatePresence>
                <span className="font-sans text-base font-medium text-text-secondary"> /mês</span>
              </p>
              {period === "anual" && plan.annualCents > 0 ? (
                <p className="text-base text-text-secondary">
                  {formatBRL(priceFor(plan, "anual"))} no ano
                  {savings ? ` · economize ${savings}%` : ""}
                </p>
              ) : (
                <p className="text-base text-text-faint">
                  {plan.annualCents > 0 && savings ? `No anual, ${savings}% a menos.` : "Sem mensalidade."}
                </p>
              )}
              <ul className="grid gap-1 text-base leading-7 text-text-secondary">
                {FEATURE_LINES[id].map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {id === "gratis" ? (
                <Link
                  href="/cadastro"
                  className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-fill px-4 text-base font-semibold"
                >
                  Começar grátis
                </Link>
              ) : featured ? (
                <div className="mt-2 grid gap-3">
                  <Link
                    href="/cadastro"
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-4 text-base font-semibold text-on-primary"
                  >
                    Testar {TRIAL_DAYS} dias grátis
                  </Link>
                  <WaitlistForm plan="pro" />
                </div>
              ) : (
                <div className="mt-2">
                  <WaitlistForm plan="studio" />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
