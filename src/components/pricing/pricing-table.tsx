"use client";

import { useState } from "react";
import Link from "next/link";
import { PLAN_ORDER, PLANS, TRIAL_DAYS, monthlyEquivalent, priceFor, type BillingPeriod, type PlanId } from "@/lib/plans/config";
import { subscriptionCheckout } from "@/lib/payments/gateway";
import { formatBRL } from "@/lib/money";

const FEATURE_LINES: Record<PlanId, string[]> = {
  gratis: ["Agenda e link de marcação", "Até 30 clientes", "50 lembretes por mês", "Sem ficha completa nem caixa"],
  pro: ["Tudo do Grátis, sem teto", "Fichas e fotos cifradas", "Recebimentos, fiado e finanças", "WhatsApp"],
  studio: ["Tudo do Pro", "Até 3 profissionais", "Mesmo cofre por enquanto", "Multi-profissional em breve"],
};

export function PricingTable({ checkout = false }: { checkout?: boolean }) {
  const [period, setPeriod] = useState<BillingPeriod>("mensal");
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div>
      <div className="mb-6 flex justify-center">
        <div className="inline-flex rounded-full bg-surface p-1 shadow-[0_0_0_1px_var(--color-border)]">
          {(["mensal", "anual"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={period === item}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${period === item ? "bg-primary text-on-primary" : "text-text-secondary"}`}
              onClick={() => setPeriod(item)}
            >
              {item === "mensal" ? "Mensal" : "Anual"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id];
          const equivalent = monthlyEquivalent(plan, period);
          const featured = id === "pro";
          return (
            <article
              key={id}
              className={`grid content-start gap-3 rounded-[20px] bg-surface p-5 shadow-[0_0_0_1px_var(--color-border)] ${featured ? "ring-2 ring-ink" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{plan.name}</h3>
                {featured ? (
                  <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-paper">
                    {TRIAL_DAYS} dias grátis
                  </span>
                ) : plan.comingSoon ? (
                  <span className="text-[11px] uppercase tracking-wide text-text-faint">Em breve</span>
                ) : null}
              </div>
              <p className="text-sm text-text-secondary">{plan.summary}</p>
              <p className="text-3xl font-semibold tracking-tight">
                {formatBRL(equivalent)}
                <span className="text-sm font-medium text-text-secondary"> /mês</span>
              </p>
              {period === "anual" && plan.annualCents > 0 ? (
                <p className="text-xs text-text-faint">{formatBRL(priceFor(plan, "anual"))} cobrados no ano</p>
              ) : null}
              <ul className="grid gap-1 text-sm text-text-secondary">
                {FEATURE_LINES[id].map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {id === "gratis" ? (
                <Link href="/cadastro" className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-fill px-4 text-sm font-semibold">
                  Começar grátis
                </Link>
              ) : plan.comingSoon ? (
                <button type="button" disabled className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-on-primary disabled:opacity-50">
                  Em breve
                </button>
              ) : checkout ? (
                <button
                  type="button"
                  className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-on-primary"
                  onClick={() => {
                    const result = subscriptionCheckout({
                      planId: id,
                      billing: period,
                      amountCents: priceFor(plan, period),
                    });
                    setNotice(result.message);
                  }}
                >
                  Assinar
                </button>
              ) : featured ? (
                <Link href="/cadastro" className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-on-primary">
                  Testar {TRIAL_DAYS} dias grátis
                </Link>
              ) : (
                <Link href="/planos" className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-on-primary">
                  Ver preços
                </Link>
              )}
            </article>
          );
        })}
      </div>
      {notice ? <p className="mt-4 text-sm text-text-secondary">{notice}</p> : null}
    </div>
  );
}
