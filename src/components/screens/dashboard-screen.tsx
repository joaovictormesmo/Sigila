"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Banner, Button, Card, PageHeader } from "@/components/ui";
import { professionLabel } from "@/lib/constants";
import { clearExampleData, loadExampleData } from "@/lib/example-data";
import { listAppointments, listPayments, listServices } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { materialCostForMonth, receivablesTotal, sumRevenue } from "@/lib/finance/calc";
import { formatBRL } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import type { AppointmentRow, PaymentRow, ServiceRow } from "@/lib/types";
import { currentMonthValue, formatTime, todayInputValue, zonedDayBounds } from "@/lib/time";

export function DashboardScreen() {
  const { userId, profile, vault } = useApp();
  const [todayCount, setTodayCount] = useState(0);
  const [nextLabel, setNextLabel] = useState<string | null>(null);
  const [revenue, setRevenue] = useState(0);
  const [profit, setProfit] = useState(0);
  const [owing, setOwing] = useState(0);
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
    const bounds = zonedDayBounds(todayInputValue());
    void (async () => {
      try {
        const [appointments, payments, services] = await Promise.all([
          listAppointments(supabase, userId),
          listPayments(supabase, userId),
          listServices(supabase, userId),
        ]);
        if (cancelled) return;
        const rows = appointments as AppointmentRow[];
        const pays = payments as PaymentRow[];
        const servs = services as ServiceRow[];
        const todayRows = rows.filter(
          (row) => row.starts_at >= bounds.startIso && row.starts_at < bounds.endIso && row.status !== "cancelado",
        );
        setTodayCount(todayRows.length);
        const upcoming = todayRows.find((row) => new Date(row.starts_at).getTime() >= Date.now());
        setNextLabel(upcoming ? formatTime(upcoming.starts_at) : null);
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
        setProfit(monthRevenue - material);
        setOwing(receivablesTotal(financePayments));
        setHasExample(
          servs.some((row) => row.is_example) || rows.some((row) => row.is_example) || pays.some((row) => row.is_example),
        );
      } catch (caught) {
        if (!cancelled) setError(humanizeError(caught));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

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

  const link = profile?.slug ? `/b/${profile.slug}` : null;

  return (
    <div>
      <PageHeader
        eyebrow={professionLabel(profile?.profession)}
        title={profile?.business_name || "Seu painel"}
        lede="O dia de hoje, o caixa do mês e o que ainda está fiado."
      />
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <p className="text-sm text-ink-soft">Hoje</p>
          <p className="font-serif text-3xl">{todayCount}</p>
          <p className="text-sm text-ink-soft">{nextLabel ? `Próximo às ${nextLabel}` : "Nenhum horário pela frente"}</p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Receita do mês</p>
          <p className="font-serif text-3xl">{formatBRL(revenue)}</p>
          <p className="text-sm text-ink-soft">Lucro depois do material: {formatBRL(profit)}</p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Fiado em aberto</p>
          <p className="font-serif text-3xl">{formatBRL(owing)}</p>
          <Link href="/recebimentos" className="text-sm underline">
            Ver quem deve
          </Link>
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
            Cria uma cliente fictícia, dois serviços e lançamentos marcados como EXEMPLO. Dá para
            apagar sem mexer no resto.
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
