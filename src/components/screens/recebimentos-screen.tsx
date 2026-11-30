"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { useToast } from "@/components/motion/toast";
import { Banner, Button, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/constants";
import { openContact } from "@/lib/crypto/records";
import { applyPaymentMethod, listAppointments, listPayments } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { listReceivables, receivablesTotal } from "@/lib/finance/calc";
import { formatBRL } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import type { AppointmentRow, PaymentRow } from "@/lib/types";
import { formatDateTime } from "@/lib/time";

export function RecebimentosScreen() {
  const { userId, vault } = useApp();
  const toast = useToast();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void Promise.all([listPayments(supabase, userId), listAppointments(supabase, userId)])
      .then(([nextPayments, nextAppointments]) => {
        if (cancelled) return;
        setPayments(nextPayments as PaymentRow[]);
        setAppointments(nextAppointments as AppointmentRow[]);
        setLoading(false);
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(humanizeError(caught));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  useEffect(() => {
    if (vault.status !== "unlocked") {
      setNames(new Map());
      return;
    }
    const keys = vault;
    let cancelled = false;
    void (async () => {
      const next = new Map<string, string>();
      for (const row of appointments) {
        try {
          const contact = await openContact(keys, row);
          next.set(row.id, contact?.name || "Sem nome");
        } catch {
          next.set(row.id, "Não foi possível abrir");
        }
      }
      if (!cancelled) setNames(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [appointments, vault]);

  const finance = payments.map((row) => ({
    id: row.id,
    appointmentId: row.appointment_id,
    amountCents: row.amount_cents,
    status: row.status,
    method: row.method,
    paidAt: row.paid_at,
  }));
  const fiado = listReceivables(finance);
  const waiting = payments.filter((row) => row.status === "pendente" && row.method !== "fiado");
  const paid = payments.filter((row) => row.status === "pago").slice(0, 12);

  async function pay(row: PaymentRow, method: PaymentMethod) {
    const supabase = createClient();
    if (!supabase) return;
    try {
      await applyPaymentMethod(supabase, row, method);
      setReloadKey((value) => value + 1);
      toast(method === "fiado" ? "Ficou em a receber." : "Recebimento anotado.");
    } catch (caught) {
      setError(humanizeError(caught));
    }
  }

  function label(appointmentId: string | null) {
    if (!appointmentId) return "Sem atendimento";
    if (vault.status !== "unlocked") return "Ficha protegida";
    return names.get(appointmentId) ?? "Ficha protegida";
  }

  return (
    <div>
      <PageHeader
        title="Recebimentos"
        lede="Pix, cartão e dinheiro entram na receita. Fiado fica em contas a receber até você registrar o pagamento."
      />
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      {loading ? (
        <div className="grid gap-3" aria-busy="true" aria-label="Carregando recebimentos">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : (
      <Card className="mb-4">
        <p className="text-sm text-ink-soft">Total fiado</p>
        <p className="font-sans text-4xl font-bold tracking-tight">{formatBRL(receivablesTotal(finance))}</p>
      </Card>
      )}
      <section className="mb-6">
        <h2 className="mb-3 font-sans font-bold tracking-tight text-2xl">Quem deve</h2>
        {loading ? null : fiado.length === 0 ? (
          <EmptyState
            title="Ninguém no fiado"
            action={<Link href="/agenda" className="inline-flex min-h-11 items-center text-accent underline">Abrir a agenda</Link>}
          >
            Quando marcar um atendimento como fiado, a pessoa aparece aqui.
          </EmptyState>
        ) : (
          <div className="grid gap-3">
            {fiado.map((item) => {
              const row = payments.find((payment) => payment.id === item.id);
              const appointment = appointments.find((entry) => entry.id === item.appointmentId);
              if (!row) return null;
              return (
                <Card key={item.id}>
                  <p className="font-medium">{label(item.appointmentId)}</p>
                  <p className="text-sm text-ink-soft">
                    {appointment ? formatDateTime(appointment.starts_at) : "Sem data"} · {formatBRL(item.amountCents)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(["pix", "cartao", "dinheiro"] as const).map((method) => (
                      <Button key={method} onClick={() => void pay(row, method)}>
                        Recebi no {PAYMENT_METHODS[method]}
                      </Button>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
      <section className="mb-6">
        <h2 className="mb-3 font-sans font-bold tracking-tight text-2xl">Ainda sem forma de pagamento</h2>
        {loading ? null : waiting.length === 0 ? (
          <p className="text-sm text-ink-soft">Nada esperando.</p>
        ) : (
          <div className="grid gap-3">
            {waiting.map((row) => (
              <Card key={row.id}>
                <p className="font-medium">{label(row.appointment_id)}</p>
                <p className="text-sm text-ink-soft">{formatBRL(row.amount_cents)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(["pix", "cartao", "dinheiro", "fiado"] as const).map((method) => (
                    <Button key={method} variant={method === "fiado" ? "secondary" : "primary"} onClick={() => void pay(row, method)}>
                      {PAYMENT_METHODS[method]}
                    </Button>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
      <section>
        <h2 className="mb-3 font-sans font-bold tracking-tight text-2xl">Últimos pagos</h2>
        <ul className="grid gap-2 text-sm">
          {paid.map((row) => (
            <li key={row.id} className="flex justify-between gap-3 rounded-2xl border border-line bg-card px-3 py-2">
              <span>{label(row.appointment_id)}</span>
              <span>
                {formatBRL(row.amount_cents)} · {row.method ? PAYMENT_METHODS[row.method] : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
