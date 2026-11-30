"use client";

import Link from "next/link";
import { useState } from "react";
import { CountUp, GrowBar, Reveal } from "@/components/motion/reveal";
import { SiteFrame } from "@/components/site-frame";
import { formatBRL } from "@/lib/money";

const APPOINTMENTS = [
  { time: "09:00", title: "EXEMPLO — Retorno", meta: "60 min · em dia" },
  { time: "14:00", title: "EXEMPLO — Horário pelo link", meta: "nome cifrado até abrir o cofre" },
  { time: "18:30", title: "EXEMPLO — Fechar o caixa", meta: "R$ 280,00 recebidos" },
];

const OWED = [
  { name: "EXEMPLO — Cliente da escova", amount: 12000 },
  { name: "EXEMPLO — Pacote de 4 sessões", amount: 8000 },
];

export function DemoScreen() {
  const [opened, setOpened] = useState(false);

  return (
    <SiteFrame>
      <div className="mx-auto max-w-3xl py-8">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-text-faint">Prévia · dados fictícios</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Um dia no Sigila, sem criar conta.</h1>
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          Tudo que aparece aqui está marcado como EXEMPLO. Nada disso é de uma cliente real e nada é gravado.
        </p>
        <Link
          href="/cadastro"
          className="mt-5 inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-on-primary"
        >
          Começar teste grátis de 14 dias
        </Link>

        <Reveal>
        <section className="mt-10 rounded-[20px] bg-surface p-6 shadow-[0_0_0_1px_var(--color-border)]">
          <h2 className="text-sm font-medium text-text-secondary">Agenda de hoje</h2>
          <ul className="mt-3 grid gap-2">
            {APPOINTMENTS.map((item) => (
              <li key={item.time} className="grid grid-cols-[64px_1fr] gap-3 text-sm">
                <span className="text-text-faint">{item.time}</span>
                <span>
                  <strong className="block">{item.title}</strong>
                  <span className="text-text-secondary">{item.meta}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        </Reveal>

        <Reveal delay={0.06}>
        <section className="mt-6 rounded-[20px] bg-surface p-6 shadow-[0_0_0_1px_var(--color-border)]">
          <h2 className="text-sm font-medium text-text-secondary">Ficha</h2>
          <p className="mt-2 font-mono text-xs break-all text-text-faint">
            EXEMPLO · ciphertext:v1:8f3a…c2e (o servidor só veria isto)
          </p>
          {opened ? (
            <p className="mt-3 text-sm leading-6">
              EXEMPLO FICTÍCIO — alergia a esmalte vermelho. Na conta de verdade este texto só aparece depois
              da frase-senha, neste navegador.
            </p>
          ) : (
            <button
              type="button"
              className="mt-3 h-10 rounded-full bg-fill px-4 text-sm font-semibold"
              onClick={() => setOpened(true)}
            >
              Simular abertura do cofre
            </button>
          )}
        </section>
        </Reveal>

        <Reveal delay={0.1}>
        <section className="mt-6 rounded-[20px] bg-surface p-6 shadow-[0_0_0_1px_var(--color-border)]">
          <h2 className="text-sm font-medium text-text-secondary">Quem está devendo</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {OWED.map((item) => (
              <li key={item.name} className="flex justify-between gap-3">
                <span>{item.name}</span>
                <span>{formatBRL(item.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
        </Reveal>

        <Reveal delay={0.14}>
        <section className="mt-10 border-t border-border pt-8">
          <p className="text-xs tracking-[0.14em] text-text-faint uppercase">Faturamento do mês</p>
          <p className="mt-2 text-5xl font-semibold tracking-tight">
            <CountUp cents={428000} />
          </p>
          <p className="mt-2 text-sm text-text-secondary">Mês anterior {formatBRL(391000)} · lucro <CountUp cents={361000} /></p>
          <div className="mt-6 max-w-md">
            <GrowBar label="Este mês" valueLabel={formatBRL(428000)} ratio={1} />
            <div className="mt-3">
              <GrowBar label="Mês anterior" valueLabel={formatBRL(391000)} ratio={391000 / 428000} />
            </div>
          </div>
        </section>
        </Reveal>
      </div>
    </SiteFrame>
  );
}
