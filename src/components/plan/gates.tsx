"use client";

import Link from "next/link";
import { useApp } from "@/components/app-provider";
import { Banner } from "@/components/ui";
import { PLANS, type PlanFeatures } from "@/lib/plans/config";
import { formatBRL } from "@/lib/money";

export function useAccess() {
  return useApp().access;
}

export function TrialBanner() {
  const { access } = useApp();
  if (access.inTrial && access.warning) {
    return (
      <Banner tone="warn">
        Faltam {access.daysLeft} {access.daysLeft === 1 ? "dia" : "dias"} de Pro grátis. Depois o plano
        volta para o Grátis e o que passar do limite fica só leitura.{" "}
        <Link href="/planos" className="underline">
          Ver planos
        </Link>
      </Banner>
    );
  }
  if (access.inTrial) {
    return (
      <Banner>
        Teste do Pro: {access.daysLeft} {access.daysLeft === 1 ? "dia restante" : "dias restantes"}, sem
        cartão.{" "}
        <Link href="/planos" className="underline">
          Ver planos
        </Link>
      </Banner>
    );
  }
  if (access.effectivePlan === "gratis") {
    return (
      <Banner tone="warn">
        Você está no Grátis. Fichas completas, caixa e WhatsApp ficam no Pro ({formatBRL(PLANS.pro.monthlyCents)}
        /mês). Os dados continuam salvos.{" "}
        <Link href="/planos" className="underline">
          Fazer upgrade
        </Link>
      </Banner>
    );
  }
  return (
    <Banner>
      Plano {PLANS[access.effectivePlan].name}.{" "}
      <Link href="/planos" className="underline">
        Gerenciar
      </Link>
    </Banner>
  );
}

export function ReadOnlyFeature({
  feature,
  children,
}: {
  feature: keyof PlanFeatures;
  children: React.ReactNode;
}) {
  const { access } = useApp();
  if (access.features[feature]) return children;
  return (
    <div>
      <div className="mb-4">
        <TrialBanner />
      </div>
      <div className="pointer-events-none opacity-70" aria-disabled="true">
        {children}
      </div>
    </div>
  );
}
