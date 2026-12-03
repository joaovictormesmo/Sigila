"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { FirstSteps } from "@/components/onboarding/first-steps";
import { RetouchReminders } from "@/components/retouch-reminders";
import { TrialBanner } from "@/components/plan/gates";
import { Banner, Button, Card, PageHeader, Skeleton } from "@/components/ui";
import { professionLabel } from "@/lib/constants";
import { openContact } from "@/lib/crypto/records";
import { clearExampleData, loadExampleData } from "@/lib/example-data";
import { listAppointments, listGoals, listPayments, listProLabore, listServices } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { listReceivables, materialCostForMonth, sumProLabore, sumRevenue } from "@/lib/finance/calc";
import { CountUp, GrowBar, Pressable, Reveal } from "@/components/motion/reveal";
import { formatBRL } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import type { AppointmentRow, GoalRow, PaymentRow, ProLaboreRow, ServiceRow } from "@/lib/types";
import { currentMonthValue, formatTime, todayInputValue, zonedDayBounds } from "@/lib/time";

type TodayItem = { id: string; time: string; title: string };
type DebtItem = { id: string; name: string; amount: number };

function shiftMonth(year: number, month: number) {
  if (month === 1) return { year: year - 1, month: 12 };
  return { year, month: month - 1 };
}

export function DashboardScreen() {
  const { userId, profile, vault } = useApp();
  const [today, setToday] = useState<TodayItem[]>([]);
  const [revenue, setRevenue] = useState(0);
  const [previous, setPrevious] = useState(0);
  const [profit, setProfit] = useState(0);
  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [withdrawn, setWithdrawn] = useState(0);
  const [goal, setGoal] = useState(0);
  const [hasExample, setHasExample] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    const month = currentMonthValue();
    const [year, monthNumber] = month.split("-").map(Number);
    const prior = shiftMonth(year, monthNumber);
    const bounds = zonedDayBounds(todayInputValue());
    void (async () => {
      try {
        const [appointments, payments, services, transfers, goals] = await Promise.all([
          listAppointments(supabase, userId),
          listPayments(supabase, userId),
          listServices(supabase, userId),
          listProLabore(supabase, userId),
          listGoals(supabase, userId),
        ]);
        if (cancelled) return;
        const rows = appointments as AppointmentRow[];
        const pays = payments as PaymentRow[];
        const servs = services as ServiceRow[];
        const financeAppointments = rows.map((row) => ({
          id: row.id,
          serviceId: row.service_id,
          serviceName: servs.find((service) => service.id === row.service_id)?.name ?? "Serviço",
          materialCostCents: row.material_cost_cents,
        }));
        const financePayments = pays.map((row) => ({
          id: row.id,
          appointmentId: row.appointment_id,
          amountCents: row.amount_cents,
          status: row.status,
          method: row.method,
          paidAt: row.paid_at,
        }));
        const monthRevenue = sumRevenue(financePayments, year, monthNumber);
        const material = materialCostForMonth(financeAppointments, financePayments, year, monthNumber);
        setRevenue(monthRevenue);
        setPrevious(sumRevenue(financePayments, prior.year, prior.month));
        setProfit(monthRevenue - material);
        const todayRows = rows.filter(
          (row) => row.starts_at >= bounds.startIso && row.starts_at < bounds.endIso && row.status !== "cancelado",
        );
        const names = new Map<string, string>();
        if (vault.status === "unlocked") {
          for (const row of todayRows) {
            try {
              const contact = await openContact(vault, row);
              if (contact?.name) names.set(row.id, contact.name);
            } catch {
              names.set(row.id, "Não foi possível abrir");
            }
          }
        }
        setToday(
          todayRows.map((row) => ({
            id: row.id,
            time: formatTime(row.starts_at),
            title: names.get(row.id) || (vault.status === "unlocked" ? "Sem nome" : "Ficha protegida"),
          })),
        );
        const owed = listReceivables(financePayments);
        const debtNames = new Map<string, string>();
        if (vault.status === "unlocked") {
          for (const item of owed) {
            const row = rows.find((entry) => entry.id === item.appointmentId);
            if (!row) continue;
            try {
              const contact = await openContact(vault, row);
              if (contact?.name) debtNames.set(item.id, contact.name);
            } catch {
              debtNames.set(item.id, "Não foi possível abrir");
            }
          }
        }
        setDebts(
          owed.map((item) => ({
            id: item.id,
            name: debtNames.get(item.id) || "Ficha protegida",
            amount: item.amountCents,
          })),
        );
        setWithdrawn(
          sumProLabore(
            (transfers as ProLaboreRow[]).map((row) => ({
              amountCents: row.amount_cents,
              transferredOn: row.transferred_on,
            })),
            year,
            monthNumber,
          ),
        );
        const monthGoal = (goals as GoalRow[]).find((row) => row.month.startsWith(month));
        setGoal(monthGoal?.target_cents ?? 0);
        setHasExample(servs.some((row) => row.is_example) || rows.some((row) => row.is_example));
        if (!cancelled) setLoading(false);
      } catch (caught) {
        if (!cancelled) {
          setError(humanizeError(caught));
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey, vault]);

  async function withExample(action: "load" | "clear") {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    if (action === "load" && vault.status !== "unlocked") {
      setError("Abra o cofre antes. A cliente de exemplo precisa ser cifrada.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (action === "clear") await clearExampleData(supabase, userId);
      else await loadExampleData(supabase, userId, vault.status === "unlocked" ? vault.aesKey : (null as never));
      setReloadKey((value) => value + 1);
    } catch (caught) {
      setError(humanizeError(caught));
    } finally {
      setBusy(false);
    }
  }

  const peak = Math.max(revenue, previous, 1);
  const link = profile?.slug ? `/b/${profile.slug}` : null;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow={professionLabel(profile?.profession)}
        title={profile?.business_name || "Seu painel"}
        lede="Dois números do mês. O resto fica em segundo plano."
      />
      <div className="mb-8">
        <TrialBanner />
      </div>
      <FirstSteps />
      {error ? (
        <div className="mb-6">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      {loading ? (
        <div className="grid gap-3" aria-busy="true" aria-label="Carregando o painel">
          <Skeleton className="h-28" />
          <Skeleton className="h-16" />
        </div>
      ) : (
      <>
      <Reveal>
        <div className="grid gap-10 border-b border-line/80 pb-10 sm:grid-cols-[1.4fr_0.8fr] sm:items-end">
          <div>
            <p className="text-xs tracking-[0.14em] text-ink-soft uppercase">Faturamento do mês</p>
            <p className="mt-2 text-5xl font-semibold tracking-tight text-ink sm:text-6xl">
              <CountUp cents={revenue} />
            </p>
            <p className="mt-3 text-sm text-ink-soft">
              Mês anterior {formatBRL(previous)}
              {previous > 0 ? ` · ${revenue >= previous ? "acima" : "abaixo"}` : ""}
            </p>
          </div>
          <div>
            <p className="text-xs tracking-[0.14em] text-ink-soft uppercase">Lucro</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">
              <CountUp cents={profit} />
            </p>
            <p className="mt-2 text-sm text-ink-soft">Depois do material, antes do pró-labore.</p>
          </div>
        </div>
      </Reveal>
      <Reveal delay={0.08} className="mt-8 max-w-xl">
        <div className="grid gap-4">
          <GrowBar label="Este mês" valueLabel={formatBRL(revenue)} ratio={revenue / peak} />
          <GrowBar label="Mês anterior" valueLabel={formatBRL(previous)} ratio={previous / peak} />
        </div>
      </Reveal>
      </>
      )}
      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <RetouchReminders />
        </div>
        <Reveal>
          <Pressable>
            <Card className="border-line/70 shadow-none">
              <h2 className="text-sm font-medium text-ink-soft">Hoje</h2>
              {today.length === 0 ? (
                <p className="mt-4 text-sm text-ink-soft">Nenhum atendimento neste dia.</p>
              ) : (
                <ul className="mt-4 grid gap-3 text-sm">
                  {today.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span className="text-ink-soft">{item.time}</span>
                      <span className="truncate">{item.title}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/agenda" className="mt-4 inline-block text-sm text-ink-soft underline">
                Abrir a agenda
              </Link>
            </Card>
          </Pressable>
        </Reveal>
        <Reveal delay={0.06}>
          <Pressable>
            <Card className="border-line/70 shadow-none">
              <h2 className="text-sm font-medium text-ink-soft">Quem deve</h2>
              {debts.length === 0 ? (
                <p className="mt-4 text-sm text-ink-soft">Ninguém no fiado.</p>
              ) : (
                <ul className="mt-4 grid gap-3 text-sm">
                  {debts.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span className="truncate">{item.name}</span>
                      <span>{formatBRL(item.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </Pressable>
        </Reveal>
        <Reveal delay={0.1}>
          <Pressable>
            <Card className="border-line/70 shadow-none">
              <h2 className="text-sm font-medium text-ink-soft">Pró-labore</h2>
              <p className="mt-3 text-2xl font-semibold tracking-tight">
                <CountUp cents={withdrawn} />
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                Meta {goal > 0 ? formatBRL(goal) : "ainda não definida"}
              </p>
              <div className="mt-4">
                <GrowBar
                  label="Retirado"
                  valueLabel={formatBRL(withdrawn)}
                  ratio={withdrawn / Math.max(goal, withdrawn, 1)}
                />
              </div>
            </Card>
          </Pressable>
        </Reveal>
        <Reveal delay={0.14}>
          <Card className="border-line/70 shadow-none">
            <h2 className="text-sm font-medium text-ink-soft">Link e exemplo</h2>
            {link ? (
              <p className="mt-3 break-all text-sm">
                <Link href={link} className="underline">
                  {link}
                </Link>
              </p>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">O link público aparece depois do começo.</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button disabled={busy} onClick={() => void withExample("load")}>
                Carregar exemplo
              </Button>
              {hasExample ? (
                <Button variant="secondary" disabled={busy} onClick={() => void withExample("clear")}>
                  Apagar exemplo
                </Button>
              ) : null}
            </div>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
