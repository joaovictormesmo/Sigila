"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SigilaLock } from "@/components/brand/sigila-lock";
import { CountUp, GrowBar } from "@/components/motion/reveal";
import { useToast } from "@/components/motion/toast";
import { ExampleBadge } from "@/components/ui";
import { SiteFrame } from "@/components/site-frame";
import { track } from "@/lib/analytics";
import {
  DEMO_APPOINTMENTS,
  DEMO_SEED,
  nextDemoId,
  receivables,
  summarize,
  type DemoAppointment,
  type DemoEntry,
} from "@/lib/demo/ledger";
import { formatBRL, parseBRLToCents } from "@/lib/money";

export function DemoScreen() {
  const [entries, setEntries] = useState<DemoEntry[]>(DEMO_SEED);
  const [appointments, setAppointments] = useState<DemoAppointment[]>(DEMO_APPOINTMENTS);
  const [opened, setOpened] = useState(false);
  const [time, setTime] = useState("11:00");
  const [title, setTitle] = useState("Manicure");
  const [payLabel, setPayLabel] = useState("Atendimento à vista");
  const [payAmount, setPayAmount] = useState("80,00");
  const [debtLabel, setDebtLabel] = useState("Pacote em aberto");
  const [debtAmount, setDebtAmount] = useState("50,00");
  const [formError, setFormError] = useState<string | null>(null);
  const toast = useToast();

  useEffect(() => {
    track("demo");
  }, []);

  const summary = useMemo(() => summarize(entries), [entries]);
  const owed = receivables(entries);
  const peak = Math.max(summary.atual.revenueCents, summary.anterior.revenueCents, 1);

  function addAppointment() {
    const clean = title.trim();
    if (!/^\d{2}:\d{2}$/.test(time) || clean.length < 2) {
      setFormError("Informe um horário e o nome do serviço.");
      return;
    }
    setFormError(null);
    setAppointments((current) => [
      ...current,
      { id: nextDemoId(), time, title: clean, detail: "marcado agora nesta prévia" },
    ]);
    toast("Horário de exemplo marcado. Nada foi gravado.");
  }

  function addMoney(kind: "recebido" | "fiado") {
    const label = (kind === "recebido" ? payLabel : debtLabel).trim();
    const cents = parseBRLToCents(kind === "recebido" ? payAmount : debtAmount);
    if (!label || cents === null || cents <= 0) {
      setFormError("Informe um nome e um valor, como 80,00.");
      return;
    }
    setFormError(null);
    setEntries((current) => [
      ...current,
      { id: nextDemoId(), kind, label, amountCents: cents, materialCents: 0, month: "atual" },
    ]);
    toast(kind === "recebido" ? "Recebimento de exemplo anotado." : "Fiado de exemplo anotado.");
  }

  return (
    <SiteFrame>
      <div className="mx-auto max-w-3xl py-8 pb-28">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-medium uppercase tracking-[0.14em] text-text-faint">Prévia</p>
          <ExampleBadge />
        </div>
        <h1 className="mt-3 font-sans text-3xl font-bold tracking-tight sm:text-4xl">Um dia no sigila, sem criar conta.</h1>
        <p className="mt-3 max-w-xl text-lg leading-8 text-text-secondary">
          Tudo que aparece aqui é fictício e está marcado como exemplo. Nada é gravado. O faturamento, o lucro e a
          barra do mês saem dos mesmos lançamentos.
        </p>

        <section className="mt-10 rounded-3xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium">Agenda de hoje</h2>
            <ExampleBadge />
          </div>
          <ul className="mt-4 grid gap-3">
            {appointments.map((item) => (
              <li key={item.id} className="grid grid-cols-[4.5rem_1fr] gap-3 text-base">
                <span className="text-text-faint">{item.time}</span>
                <span>
                  <strong className="block font-medium">EXEMPLO — {item.title}</strong>
                  <span className="text-text-secondary">{item.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <form
            className="mt-5 grid gap-3 border-t border-border pt-4 sm:grid-cols-[7rem_1fr_auto]"
            onSubmit={(event) => {
              event.preventDefault();
              addAppointment();
            }}
          >
            <label className="grid gap-1 text-sm">
              Horário
              <input
                className="min-h-11 rounded-xl border border-border bg-background px-3"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                inputMode="numeric"
                aria-label="Horário do atendimento de exemplo"
              />
            </label>
            <label className="grid gap-1 text-sm">
              Serviço
              <input
                className="min-h-11 rounded-xl border border-border bg-background px-3"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>
            <button
              type="submit"
              className="mt-auto inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-4 font-semibold text-on-primary"
            >
              Marcar horário
            </button>
          </form>
        </section>

        <section className="mt-4 rounded-3xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium">Ficha</h2>
            <ExampleBadge />
          </div>
          <div className="mt-4 flex items-start gap-4">
            <SigilaLock
              open={opened}
              size={64}
              label={opened ? "Cofre de exemplo aberto" : "Cofre de exemplo fechado"}
            />
            <div className="min-w-0 flex-1">
              {opened ? (
                <p className="text-base leading-7">
                  EXEMPLO FICTÍCIO — alergia a esmalte vermelho. Na conta de verdade este texto só aparece depois da
                  senha do cofre, neste navegador.
                </p>
              ) : (
                <p className="font-mono text-sm break-all text-text-faint">EXEMPLO · ciphertext:v1:8f3a…c2e</p>
              )}
            </div>
          </div>
          {opened ? null : (
            <button
              type="button"
              className="press mt-4 inline-flex min-h-11 items-center rounded-[40px] bg-primary px-4 font-semibold text-on-primary"
              onClick={() => setOpened(true)}
            >
              Simular abertura do cofre
            </button>
          )}
        </section>

        <section className="mt-4 rounded-3xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium">Quem está devendo</h2>
            <ExampleBadge />
          </div>
          <ul className="mt-3 grid gap-2 text-base">
            {owed.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>EXEMPLO — {item.label}</span>
                <span>{formatBRL(item.amountCents)}</span>
              </li>
            ))}
          </ul>
          <form
            className="mt-5 grid gap-3 border-t border-border pt-4"
            onSubmit={(event) => {
              event.preventDefault();
              addMoney("fiado");
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Nome
                <input className="min-h-11 rounded-xl border border-border bg-background px-3" value={debtLabel} onChange={(event) => setDebtLabel(event.target.value)} />
              </label>
              <label className="grid gap-1 text-sm">
                Valor
                <input className="min-h-11 rounded-xl border border-border bg-background px-3" value={debtAmount} onChange={(event) => setDebtAmount(event.target.value)} inputMode="decimal" />
              </label>
            </div>
            <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full border border-border px-4 font-semibold">
              Registrar fiado
            </button>
          </form>
        </section>

        <section className="mt-4 rounded-3xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium">Recebimento</h2>
            <ExampleBadge />
          </div>
          <form
            className="mt-4 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              addMoney("recebido");
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                O que foi
                <input className="min-h-11 rounded-xl border border-border bg-background px-3" value={payLabel} onChange={(event) => setPayLabel(event.target.value)} />
              </label>
              <label className="grid gap-1 text-sm">
                Valor recebido
                <input className="min-h-11 rounded-xl border border-border bg-background px-3" value={payAmount} onChange={(event) => setPayAmount(event.target.value)} inputMode="decimal" />
              </label>
            </div>
            <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-4 font-semibold text-on-primary">
              Registrar recebimento
            </button>
          </form>
        </section>

        {formError ? (
          <p className="mt-4 text-base text-danger" role="alert">
            {formError}
          </p>
        ) : null}

        <section className="mt-10 border-t border-border pt-8" aria-live="polite">
          <div className="flex items-center gap-3">
            <p className="text-sm tracking-[0.14em] text-text-faint uppercase">Faturamento do mês</p>
            <ExampleBadge />
          </div>
          <p className="mt-2 font-sans text-4xl font-bold tracking-tight">
            <CountUp cents={summary.atual.revenueCents} />
          </p>
          <p className="mt-2 text-base text-text-secondary">
            Mês anterior {formatBRL(summary.anterior.revenueCents)} · lucro <CountUp cents={summary.atual.profitCents} /> · a
            receber <CountUp cents={summary.aReceberCents} />
          </p>
          <div className="mt-6 max-w-md">
            <GrowBar label="Este mês" valueLabel={formatBRL(summary.atual.revenueCents)} ratio={summary.atual.revenueCents / peak} />
            <div className="mt-3">
              <GrowBar label="Mês anterior" valueLabel={formatBRL(summary.anterior.revenueCents)} ratio={summary.anterior.revenueCents / peak} />
            </div>
          </div>
        </section>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <p className="text-base">Gostou?</p>
          <Link href="/cadastro" className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 font-semibold text-on-primary">
            Crie sua conta
          </Link>
        </div>
      </div>
    </SiteFrame>
  );
}
