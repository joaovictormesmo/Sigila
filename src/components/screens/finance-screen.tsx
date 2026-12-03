"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { CountUp } from "@/components/motion/reveal";
import { Banner, Button, Card, EmptyState, PageHeader, Skeleton, TextInput } from "@/components/ui";
import { listAppointments, listPayments, listProLabore, listServices } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import {
  businessCash,
  materialCostForMonth,
  profitByService,
  receivablesTotal,
  sumProLabore,
  sumRevenue,
} from "@/lib/finance/calc";
import { formatBRL } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import type { AppointmentRow, PaymentRow, ProLaboreRow, ServiceRow } from "@/lib/types";
import { currentMonthValue, formatMonth } from "@/lib/time";

export function FinanceScreen() {
  const { userId } = useApp();
  const [month, setMonth] = useState(currentMonthValue());
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [transfers, setTransfers] = useState<ProLaboreRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    void Promise.all([
      listAppointments(supabase, userId),
      listPayments(supabase, userId),
      listServices(supabase, userId),
      listProLabore(supabase, userId),
    ])
      .then(([nextAppointments, nextPayments, nextServices, nextTransfers]) => {
        if (cancelled) return;
        setAppointments(nextAppointments as AppointmentRow[]);
        setPayments(nextPayments as PaymentRow[]);
        setServices(nextServices as ServiceRow[]);
        setTransfers(nextTransfers as ProLaboreRow[]);
        setLoading(false);
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const [year = new Date().getFullYear(), monthNumber = 1] = month.split("-").map(Number);
  const safeYear = Number.isFinite(year) ? year : new Date().getFullYear();
  const safeMonth = Number.isFinite(monthNumber) ? monthNumber : 1;
  const financePayments = payments.map((row) => ({
    id: row.id,
    appointmentId: row.appointment_id,
    amountCents: row.amount_cents,
    status: row.status,
    method: row.method,
    paidAt: row.paid_at,
  }));
  const financeAppointments = appointments.map((row) => ({
    id: row.id,
    serviceId: row.service_id,
    serviceName: services.find((service) => service.id === row.service_id)?.name ?? "Serviço removido",
    materialCostCents: row.material_cost_cents,
  }));
  const revenue = sumRevenue(financePayments, safeYear, safeMonth);
  const material = materialCostForMonth(financeAppointments, financePayments, safeYear, safeMonth);
  const proLabore = sumProLabore(
    transfers.map((row) => ({ amountCents: row.amount_cents, transferredOn: row.transferred_on })),
    safeYear,
    safeMonth,
  );
  const rows = profitByService(financeAppointments, financePayments, safeYear, safeMonth);

  return (
    <div>
      <PageHeader
        title="Caixa do negócio"
        lede="Entradas são o que foi marcado como pago no mês. O fiado fica em a receber, separado das contas pessoais."
        action={<TextInput type="month" className="max-w-44" value={month} onChange={(event) => setMonth(event.target.value)} />}
      />
      <p className="mb-4 text-base text-text-secondary">
        As contas da casa ficam em <Link href="/pessoal" className="text-accent underline">Pessoal</Link>.
      </p>
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <p className="mb-4 text-sm text-ink-soft capitalize">{formatMonth(safeYear, safeMonth)}</p>
      {loading ? (
        <div className="grid gap-3 md:grid-cols-3" aria-busy="true" aria-label="Carregando o caixa">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : revenue === 0 && receivablesTotal(financePayments) === 0 ? (
        <EmptyState title="Caixa zerado neste mês">
          Quando um atendimento for marcado como pago, a entrada aparece aqui. As contas da casa continuam em Pessoal.
        </EmptyState>
      ) : (
      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <p className="text-sm text-ink-soft">Entradas</p>
          <p className="font-sans text-3xl font-bold tracking-tight"><CountUp cents={revenue} /></p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">A receber</p>
          <p className="font-sans text-3xl font-bold tracking-tight"><CountUp cents={receivablesTotal(financePayments)} /></p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Material</p>
          <p className="font-sans text-3xl font-bold tracking-tight"><CountUp cents={material} /></p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Lucro dos serviços</p>
          <p className="font-sans text-3xl font-bold tracking-tight"><CountUp cents={revenue - material} /></p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Caixa após pró-labore</p>
          <p className="font-sans text-3xl font-bold tracking-tight"><CountUp cents={businessCash({ revenueCents: revenue, materialCents: material, proLaboreCents: proLabore })} /></p>
        </Card>
      </div>
      )}
      <p className="mt-3 text-sm text-ink-soft">Fiado em aberto, somando todos os meses: {formatBRL(receivablesTotal(financePayments))}.</p>
      <div className="mt-8 mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-sans text-2xl font-bold tracking-tight">Lucro por serviço</h2>
        <Button
          variant="secondary"
          onClick={() => {
            const lines = [
              ["mês", "entradas", "a receber", "lucro"],
              [month, String(revenue / 100), String(receivablesTotal(financePayments) / 100), String((revenue - material) / 100)],
              [],
              ["serviço", "atendimentos", "receita", "material", "lucro"],
              ...rows.map((row) => [
                row.serviceName,
                String(row.count),
                String(row.revenueCents / 100),
                String(row.materialCents / 100),
                String(row.profitCents / 100),
              ]),
            ];
            const csv = lines
              .map((line) => line.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
              .join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `sigila-caixa-${month}.csv`;
            anchor.click();
            URL.revokeObjectURL(url);
          }}
        >
          Exportar CSV
        </Button>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="Sem pagamentos neste mês"
          action={<Link href="/agenda" className="inline-flex min-h-11 items-center text-accent underline">Abrir a agenda</Link>}
        >
          Quando um atendimento for marcado como pago, ele entra aqui.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card shadow-sm">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-medium">Serviço</th>
                <th className="px-4 py-3 font-medium">Atendimentos</th>
                <th className="px-4 py-3 font-medium">Receita</th>
                <th className="px-4 py-3 font-medium">Material</th>
                <th className="px-4 py-3 font-medium">Lucro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.serviceId ?? row.serviceName} className="border-t border-line">
                  <td className="px-4 py-3">{row.serviceName}</td>
                  <td className="px-4 py-3">{row.count}</td>
                  <td className="px-4 py-3">{formatBRL(row.revenueCents)}</td>
                  <td className="px-4 py-3">{formatBRL(row.materialCents)}</td>
                  <td className="px-4 py-3">{formatBRL(row.profitCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
