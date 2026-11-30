"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Banner, Card, EmptyState, PageHeader, TextInput } from "@/components/ui";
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

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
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
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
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
        title="Financeiro"
        lede="Receita é o que foi marcado como pago no mês. O material entra uma vez por atendimento. Pró-labore sai do caixa, mas não muda o lucro de cada serviço."
        action={<TextInput type="month" className="max-w-44" value={month} onChange={(event) => setMonth(event.target.value)} />}
      />
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <p className="mb-4 text-sm capitalize text-ink-soft">{formatMonth(safeYear, safeMonth)}</p>
      <div className="grid gap-3 md:grid-cols-4">
        <Card>
          <p className="text-sm text-ink-soft">Receita</p>
          <p className="font-serif text-3xl">{formatBRL(revenue)}</p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Material</p>
          <p className="font-serif text-3xl">{formatBRL(material)}</p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Lucro dos serviços</p>
          <p className="font-serif text-3xl">{formatBRL(revenue - material)}</p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Caixa após pró-labore</p>
          <p className="font-serif text-3xl">{formatBRL(businessCash({ revenueCents: revenue, materialCents: material, proLaboreCents: proLabore }))}</p>
        </Card>
      </div>
      <p className="mt-3 text-sm text-ink-soft">Fiado em aberto, somando todos os meses: {formatBRL(receivablesTotal(financePayments))}.</p>
      <h2 className="mt-8 mb-3 font-serif text-2xl">Lucro por serviço</h2>
      {rows.length === 0 ? (
        <EmptyState title="Sem pagamentos neste mês">Quando um atendimento for marcado como pago, ele entra aqui.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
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
