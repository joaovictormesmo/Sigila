"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { TrialBanner } from "@/components/plan/gates";
import { Banner, Button, Card, PageHeader } from "@/components/ui";
import { professionLabel } from "@/lib/constants";
import { openContact } from "@/lib/crypto/records";
import { clearExampleData, loadExampleData } from "@/lib/example-data";
import { listAppointments, listGoals, listPayments, listProLabore, listServices } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { listReceivables, materialCostForMonth, sumProLabore, sumRevenue } from "@/lib/finance/calc";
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

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const width = max <= 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  return (
    <div>
      <div className="mb-1 flex justify-between gap-3 text-xs text-ink-soft">
        <span>{label}</span>
        <span>{formatBRL(value)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-paper-deep">
        <div className="h-full bg-pine" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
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
      } catch (caught) {
        if (!cancelled) setError(humanizeError(caught));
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
    <div>
      <PageHeader
        eyebrow={professionLabel(profile?.profession)}
        title={profile?.business_name || "Seu painel"}
        lede="Hoje, o mês contra o mês anterior, e o que ainda está fiado."
      />
      <div className="mb-4">
        <TrialBanner />
      </div>
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <h2 className="font-serif text-2xl">Hoje</h2>
          {today.length === 0 ? (
            <p className="mt-2 text-sm text-ink-soft">Nenhum atendimento neste dia.</p>
          ) : (
            <ul className="mt-3 grid gap-2 text-sm">
              {today.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span>{item.time}</span>
                  <span className="truncate">{item.title}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/agenda" className="mt-3 inline-block text-sm underline">
            Abrir a agenda
          </Link>
        </Card>
        <Card>
          <h2 className="font-serif text-2xl">Faturamento</h2>
          <div className="mt-3 grid gap-3">
            <Bar label="Este mês" value={revenue} max={peak} />
            <Bar label="Mês anterior" value={previous} max={peak} />
          </div>
          <p className="mt-3 text-sm text-ink-soft">Lucro depois do material: {formatBRL(profit)}</p>
        </Card>
        <Card>
          <h2 className="font-serif text-2xl">Fiado</h2>
          {debts.length === 0 ? (
            <p className="mt-2 text-sm text-ink-soft">Ninguém deve neste momento.</p>
          ) : (
            <ul className="mt-3 grid gap-2 text-sm">
              {debts.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span className="truncate">{item.name}</span>
                  <span>{formatBRL(item.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="font-serif text-2xl">Pró-labore</h2>
          <p className="mt-2 text-3xl font-semibold">{formatBRL(withdrawn)}</p>
          <p className="text-sm text-ink-soft">Meta do mês: {goal > 0 ? formatBRL(goal) : "ainda não definida"}</p>
          <div className="mt-3">
            <Bar label="Retirado" value={withdrawn} max={Math.max(goal, withdrawn, 1)} />
          </div>
        </Card>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <Card>
          <h2 className="font-serif text-2xl">Link para a cliente</h2>
          {link ? (
            <p className="mt-2 break-all text-sm">
              <Link href={link} className="underline">
                {link}
              </Link>
            </p>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">Defina o link em Ajustes.</p>
          )}
        </Card>
        <Card>
          <h2 className="font-serif text-2xl">Dados de exemplo</h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            Cria uma cliente fictícia, dois serviços e lançamentos marcados como EXEMPLO.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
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
      </div>
    </div>
  );
}
