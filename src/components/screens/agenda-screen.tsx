"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { SigilaLock } from "@/components/brand/sigila-lock";
import { CountUp } from "@/components/motion/reveal";
import { CheckoutSheet } from "@/components/checkout-sheet";
import { FichaAgendaNote } from "@/components/ficha-note";
import { OnlineBookingBlock } from "@/components/online-booking-block";
import { RetouchReminders } from "@/components/retouch-reminders";
import { NoShowHint, StatusPill } from "@/components/status-pill";
import { useToast } from "@/components/motion/toast";
import { track } from "@/lib/analytics";
import {
  Banner,
  Button,
  Card,
  EmptyState,
  ExampleBadge,
  Field,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  TextArea,
  TextInput,
} from "@/components/ui";
import { canCheckout, isScheduledStatus, paymentSummaryLabel } from "@/lib/checkout/calc";
import { FICHA_BADGE_LABEL, appointmentClinical, fichaStatus, intakeLink, samePhone, type FichaBadge } from "@/lib/clinical";
import { emptyClient, latestSignedAnamnesis, openClient, openContact, openNotes, type ClientSensitive } from "@/lib/crypto/records";
import { encryptJson } from "@/lib/crypto/vault";
import {
  cancelAppointment,
  checkoutAppointment,
  createAppointment,
  insertClient,
  listAppointmentItems,
  listAppointments,
  listBookingBlocks,
  listClients,
  listPayments,
  listPendingIntakes,
  listServiceAddons,
  listServices,
  markNoShow,
  updateAppointment,
} from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { formatBRL } from "@/lib/money";
import { patchTestAlert, patchTestStatus } from "@/lib/patch-test";
import { buildFichaRequest, buildWaMeLink } from "@/lib/whatsapp/sender";
import { createClient } from "@/lib/supabase/client";
import type { AppointmentItemRow, AppointmentRow, ClientRow, PaymentRow, PendingIntakeRow, ServiceAddonRow, ServiceRow } from "@/lib/types";
import {
  addCalendarDays,
  formatDayLabel,
  formatTime,
  todayInputValue,
  toDateInput,
  weekdayKey,
  zonedDayBounds,
  zonedParts,
  zonedWallTimeToUtc,
} from "@/lib/time";

const WEEK_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

function weekStart(date: string) {
  const index = WEEK_KEYS.indexOf(weekdayKey(date));
  return addCalendarDays(date, index < 0 ? 0 : -index);
}

type Opened = { name: string; phone: string; notes: string; clientNote: string };

function itemLabel(rows: AppointmentItemRow[]): string {
  return rows.map((row) => row.name).join(" + ");
}

function clientForAppointment(
  row: AppointmentRow,
  phone: string,
  openedClients: Map<string, ClientSensitive>,
): ClientSensitive | null {
  if (row.client_id) {
    const linked = openedClients.get(row.client_id);
    if (linked) return linked;
  }
  if (!phone) return null;
  for (const client of openedClients.values()) {
    if (samePhone(client.phone, phone)) return client;
  }
  return null;
}

export function AgendaScreen() {
  const { userId, vault, access, profile } = useApp();
  const toast = useToast();
  const [day, setDay] = useState(todayInputValue());
  const [view, setView] = useState<"dia" | "semana">("dia");
  const [loading, setLoading] = useState(true);
  const [remindersUsed, setRemindersUsed] = useState<number | null>(null);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [addons, setAddons] = useState<ServiceAddonRow[]>([]);
  const [blocks, setBlocks] = useState<Array<{ id: string; phone_hash: string }>>([]);
  const [noShows, setNoShows] = useState<Array<{ id: string; client_id: string | null }>>([]);
  const [items, setItems] = useState<AppointmentItemRow[]>([]);
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [pendingIntakes, setPendingIntakes] = useState<PendingIntakeRow[]>([]);
  const [origin, setOrigin] = useState("");
  const [openedClients, setOpenedClients] = useState<Map<string, ClientSensitive>>(new Map());
  const [openedAppointments, setOpenedAppointments] = useState<Map<string, Opened>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<AppointmentRow | "new" | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [closedDay, setClosedDay] = useState<string | null>(null);
  const today = todayInputValue();

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    const startDay = view === "semana" ? weekStart(day) : day;
    const endDay = addCalendarDays(startDay, view === "semana" ? 7 : 1);
    const bounds = {
      startIso: zonedDayBounds(startDay).startIso,
      endIso: zonedDayBounds(endDay).startIso,
    };
    let cancelled = false;
    setLoading(true);
    void (async () => {
      try {
        const monthStart = zonedDayBounds(`${day.slice(0, 7)}-01`).startIso;
        const [nextAppointments, nextServices, nextClients, nextPayments, nextAddons, reminderCount, misses] =
          await Promise.all([
            listAppointments(supabase, userId, bounds.startIso, bounds.endIso),
            listServices(supabase, userId),
            listClients(supabase, userId),
            listPayments(supabase, userId),
            listServiceAddons(supabase, userId),
            supabase.from("reminders").select("id", { count: "exact", head: true }).eq("professional_id", userId).gte("created_at", monthStart),
            supabase.from("appointments").select("id, client_id").eq("professional_id", userId).eq("status", "faltou"),
          ]);
        if (cancelled) return;
        if (misses.error) throw misses.error;
        setServices(nextServices as ServiceRow[]);
        setClients(nextClients as ClientRow[]);
        setAddons(nextAddons as ServiceAddonRow[]);
        setNoShows((misses.data ?? []) as Array<{ id: string; client_id: string | null }>);
        try {
          setBlocks(await listBookingBlocks(supabase, userId));
        } catch {
          setBlocks([]);
        }
        const appointmentRows = nextAppointments as AppointmentRow[];
        setAppointments(appointmentRows);
        setPayments(nextPayments as PaymentRow[]);
        setRemindersUsed(reminderCount.count ?? 0);
        const nextItems = (await listAppointmentItems(
          supabase,
          appointmentRows.map((row) => row.id),
        )) as AppointmentItemRow[];
        if (cancelled) return;
        setItems(nextItems);
        try {
          setPendingIntakes((await listPendingIntakes(supabase, userId)) as PendingIntakeRow[]);
        } catch {
          setPendingIntakes([]);
        }
      } catch (caught) {
        if (!cancelled) setError(humanizeError(caught));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, day, reloadKey, view]);

  useEffect(() => {
    if (vault.status !== "unlocked") {
      setOpenedClients(new Map());
      setOpenedAppointments(new Map());
      return;
    }
    const keys = vault;
    let cancelled = false;
    void (async () => {
      const clientMap = new Map<string, ClientSensitive>();
      for (const row of clients) {
        try {
          clientMap.set(row.id, await openClient(keys.aesKey, row.ciphertext, row.iv));
        } catch {
          clientMap.set(row.id, { ...emptyClient(), name: "Não foi possível abrir" });
        }
      }
      const appointmentMap = new Map<string, Opened>();
      for (const row of appointments) {
        let name = "Protegido";
        let phone = "";
        let clientNote = "";
        try {
          const contact = await openContact(keys, row);
          if (contact?.name) name = contact.name;
          if (contact?.phone) phone = contact.phone;
          if (contact?.note) clientNote = contact.note;
        } catch {
          name = "Não foi possível abrir";
        }
        if (name === "Protegido" && row.client_id && clientMap.get(row.client_id)?.name) {
          name = clientMap.get(row.client_id)!.name;
          phone = clientMap.get(row.client_id)!.phone;
        }
        let notes = "";
        try {
          notes = await openNotes(keys.aesKey, row.notes_ciphertext, row.notes_iv);
        } catch {
          notes = "";
        }
        appointmentMap.set(row.id, { name, phone, notes, clientNote });
      }
      if (!cancelled) {
        setOpenedClients(clientMap);
        setOpenedAppointments(appointmentMap);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [vault, clients, appointments]);

  const unlocked = vault.status === "unlocked" ? vault : null;
  const checkoutRow = appointments.find((row) => row.id === checkoutId) ?? null;

  function fichaFor(row: AppointmentRow): { badge: FichaBadge | null; patchMessage: string | null; whatsAppHref: string | null } {
    const rowItems = items.filter((item) => item.appointment_id === row.id);
    const clinical = appointmentClinical(services, rowItems, row.service_id);
    const opened = openedAppointments.get(row.id);
    const client = unlocked ? clientForAppointment(row, opened?.phone ?? "", openedClients) : null;
    const signedAt = client ? (latestSignedAnamnesis(client)?.signature.signedAt ?? null) : null;
    const pendingMatch = Boolean(
      unlocked && opened?.phone && pendingIntakes.some((intake) => samePhone(intake.phone, opened.phone)),
    );
    const badge = fichaStatus({
      vaultUnlocked: Boolean(unlocked),
      requires: clinical.requiresAnamnesis,
      validadeMeses: clinical.validadeMeses,
      signedAt,
      pendingMatch,
      appointmentStart: row.starts_at,
    });
    const readable = client && client.name !== "Não foi possível abrir" ? client : null;
    const patchMessage =
      unlocked && clinical.recommendsPatch && (readable || !client)
        ? patchTestAlert(true, patchTestStatus(readable?.patchTests ?? [], today))
        : null;
    const fichaUrl = profile?.slug && origin ? intakeLink(origin, profile.slug) : "";
    const whatsAppHref =
      opened?.phone && fichaUrl
        ? buildWaMeLink(
            opened.phone,
            buildFichaRequest({
              clientName: opened.name,
              businessName: profile?.business_name ?? "",
              url: fichaUrl,
            }),
          )
        : null;
    return { badge, patchMessage, whatsAppHref };
  }

  return (
    <div>
      <PageHeader
        title="Agenda"
        lede={formatDayLabel(day)}
        action={
          <Button
            className="hidden md:inline-flex"
            onClick={() => {
              if (!unlocked) {
                setError("Abra o cofre para gravar o nome da cliente.");
                return;
              }
              setEditor("new");
            }}
          >
            Novo atendimento
          </Button>
        }
      />
      {access.reminderLimitPerMonth && remindersUsed !== null ? (
        <div className="mb-4">
          <Banner tone={remindersUsed / access.reminderLimitPerMonth >= 0.8 ? "warn" : "info"}>
            {remindersUsed} de {access.reminderLimitPerMonth} lembretes usados neste mês.
            {remindersUsed / access.reminderLimitPerMonth >= 0.8
              ? " Você está perto do limite do Grátis."
              : ""}
          </Banner>
        </div>
      ) : null}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Visão da agenda" className="segmented inline-flex rounded-full border border-border p-1">
          {(["dia", "semana"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={view === item}
              className={`min-h-11 rounded-full px-4 ${view === item ? "bg-primary text-on-primary" : ""}`}
              onClick={() => setView(item)}
            >
              {item === "dia" ? "Dia" : "Semana"}
            </button>
          ))}
        </div>
        <Button variant="secondary" onClick={() => setDay(addCalendarDays(day, -1))}>
          Dia anterior
        </Button>
        <Button variant={day === today ? "primary" : "secondary"} onClick={() => setDay(today)}>
          Hoje
        </Button>
        <Button variant="secondary" onClick={() => setDay(addCalendarDays(day, 1))}>
          Próximo dia
        </Button>
        <TextInput type="date" className="max-w-44" value={day} onChange={(event) => setDay(event.target.value)} />
      </div>
      {view === "dia" ? (
        <DayCash
          day={day}
          isToday={day === today}
          slug={profile?.slug ?? null}
          cents={appointments.reduce((sum, row) => {
            const paid = payments
              .filter((item) => item.appointment_id === row.id && item.status === "pago")
              .reduce((inner, item) => inner + item.amount_cents, 0);
            return sum + paid;
          }, 0)}
          open={closedDay !== day}
          onClose={() => {
            setClosedDay(day);
            toast("Caixa do dia conferido. Nada foi lançado de novo.");
          }}
        />
      ) : null}
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      {loading ? (
        <div className="grid gap-3" aria-busy="true" aria-label="Carregando a agenda">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : appointments.length === 0 ? (
        <EmptyState
          title="Dia livre"
          action={
            <Button
              onClick={() => {
                if (!unlocked) {
                  setError("Abra o cofre para gravar o nome da cliente.");
                  return;
                }
                setEditor("new");
              }}
            >
              Novo atendimento
            </Button>
          }
        >
          Nenhum atendimento neste período. Marque o primeiro quando quiser.
        </EmptyState>
      ) : view === "semana" ? (
        <div className="grid gap-4">
          {Array.from({ length: 7 }, (_, index) => addCalendarDays(weekStart(day), index)).map((date) => {
            const rows = appointments.filter((row) => {
              const parts = zonedParts(new Date(row.starts_at));
              return toDateInput(parts.year, parts.month, parts.day) === date;
            });
            return (
              <section key={date}>
                <h2 className="text-base capitalize text-text-secondary">{formatDayLabel(date)}</h2>
                {rows.length === 0 ? (
                  <p className="mt-1 text-sm text-text-faint">Nenhum horário.</p>
                ) : (
                  <ul className="mt-2 grid gap-2">
                    {rows.map((row) => {
                      const note = fichaFor(row);
                      return (
                      <li key={row.id}>
                        <button
                          type="button"
                          className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 text-left"
                          onClick={() => {
                            setDay(date);
                            setView("dia");
                          }}
                        >
                          <span>
                            <span className="flex flex-wrap items-center gap-2">
                              {formatTime(row.starts_at)} · {openedAppointments.get(row.id)?.name || "Ficha protegida"}
                              <StatusPill status={row.status} />
                            </span>
                            {note.badge ? (
                              <span className="mt-0.5 block text-xs text-ink-soft">{FICHA_BADGE_LABEL[note.badge]}</span>
                            ) : null}
                          </span>
                          <span className="text-sm text-accent">Ver o dia</span>
                        </button>
                      </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-3">
          {appointments.map((row) => {
            const service = services.find((item) => item.id === row.service_id);
            const opened = openedAppointments.get(row.id);
            const related = payments.filter((item) => item.appointment_id === row.id);
            const summary = paymentSummaryLabel(
              related.map((item) => ({ status: item.status, method: item.method, amountCents: item.amount_cents })),
            );
            const openCheckout = canCheckout({
              status: row.status,
              checkedOutAt: row.checked_out_at ?? null,
              payments: related.map((item) => ({
                status: item.status,
                method: item.method,
                amountCents: item.amount_cents,
              })),
            });
            const misses = row.client_id
              ? noShows.filter((item) => item.client_id === row.client_id && item.id !== row.id).length
              : 0;
            const note = fichaFor(row);
            return (
              <Card key={row.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                      <span>
                        {formatTime(row.starts_at)} – {formatTime(row.ends_at)}
                      </span>
                      <StatusPill status={row.status} />
                    </div>
                    <h2 className="font-sans text-2xl font-bold tracking-tight">
                      {unlocked ? opened?.name || "Sem nome" : "Ficha protegida"}
                    </h2>
                    <NoShowHint count={misses} />
                    <p className="text-sm text-ink-soft">
                      {itemLabel(items.filter((item) => item.appointment_id === row.id)) ||
                        service?.name ||
                        "Serviço removido"}{" "}
                      · {formatBRL(row.price_cents)}
                    </p>
                    {summary ? <p className="text-sm font-medium">{summary}</p> : null}
                    {(row.buffer_minutes ?? 0) > 0 ? (
                      <p className="text-xs text-text-faint">Respiro de {row.buffer_minutes} min na sua agenda.</p>
                    ) : null}
                    {unlocked && opened?.clientNote ? (
                      <p className="mt-1 text-sm text-ink-soft">Observação: {opened.clientNote}</p>
                    ) : null}
                    <FichaAgendaNote badge={note.badge} patchMessage={note.patchMessage} whatsAppHref={note.whatsAppHref} />
                    {row.is_example ? (
                      <div className="mt-2">
                        <ExampleBadge />
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => setEditor(row)} disabled={!unlocked}>
                      Editar
                    </Button>
                    {openCheckout && (isScheduledStatus(row.status) || row.status === "concluido") ? (
                      <Button onClick={() => setCheckoutId(row.id)}>
                        {row.status === "concluido" ? "Receber" : "Concluir e receber"}
                      </Button>
                    ) : null}
                    {openCheckout && isScheduledStatus(row.status) ? (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          if (!window.confirm("Marcar falta? Não entra no caixa e não gera lembrete de retoque.")) return;
                          void markMissed(row.id);
                        }}
                      >
                        Faltou
                      </Button>
                    ) : null}
                    {openCheckout && row.status !== "cancelado" && row.status !== "faltou" ? (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          if (!window.confirm("Cancelar este horário?")) return;
                          void changeStatus(row.id, "cancelado").catch((caught) => setError(humanizeError(caught)));
                        }}
                      >
                        Cancelar
                      </Button>
                    ) : null}
                  </div>
                </div>
                {unlocked && opened?.phone ? (
                  <div className="mt-3">
                    <OnlineBookingBlock phone={opened.phone} blocks={blocks} onChange={() => setReloadKey((value) => value + 1)} />
                  </div>
                ) : null}
                {unlocked && opened?.phone ? (
                  <ReminderButton appointment={row} phone={opened.phone} name={opened.name} serviceName={service?.name ?? "atendimento"} />
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
      <div className="mt-6">
        <RetouchReminders />
      </div>
      {checkoutRow ? (
        <CheckoutSheet
          open
          clientName={unlocked ? openedAppointments.get(checkoutRow.id)?.name || "Sem nome" : "Ficha protegida"}
          serviceName={
            itemLabel(items.filter((item) => item.appointment_id === checkoutRow.id)) ||
            services.find((item) => item.id === checkoutRow.service_id)?.name ||
            "Atendimento"
          }
          booked={bookedLines(checkoutRow, items, services)}
          baseCents={checkoutRow.price_cents}
          addons={addons
            .filter((addon) => addon.active && addon.service_id === checkoutRow.service_id)
            .filter((addon) => !items.some((item) => item.appointment_id === checkoutRow.id && item.addon_id === addon.id))
            .map((addon) => ({ id: addon.id, name: addon.name, priceCents: addon.price_cents }))}
          phone={openedAppointments.get(checkoutRow.id)?.phone ?? ""}
          businessName={profile?.business_name || "o estúdio"}
          onClose={() => setCheckoutId(null)}
          onConfirm={async (draft) => {
            const supabase = createClient();
            if (!supabase) throw new Error("Supabase não configurado.");
            try {
              await checkoutAppointment(supabase, checkoutRow.id, draft.lines);
            } catch (caught) {
              throw new Error(humanizeError(caught));
            }
            setReloadKey((value) => value + 1);
            toast("Atendimento concluído e lançado no caixa.");
          }}
        />
      ) : null}
      {unlocked ? (
        <AppointmentDialog
          open={editor !== null}
          day={day}
          editing={editor === "new" ? null : editor}
          services={services.filter((service) => service.active || service.id === (editor !== "new" ? editor?.service_id : ""))}
          clients={clients}
          openedClients={openedClients}
          aesKey={unlocked.aesKey}
          userId={userId ?? ""}
          initialNotes={editor !== "new" && editor ? openedAppointments.get(editor.id)?.notes ?? "" : ""}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setReloadKey((value) => value + 1);
          }}
        />
      ) : null}
      <button
        type="button"
        className="press fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 inline-flex min-h-11 items-center rounded-[40px] bg-primary px-4 font-semibold text-on-primary md:hidden"
        onClick={() => {
          if (!unlocked) {
            setError("Abra o cofre para gravar o nome da cliente.");
            return;
          }
          setEditor("new");
        }}
      >
        Novo atendimento
      </button>
    </div>
  );

  async function changeStatus(id: string, status: AppointmentRow["status"]) {
    const supabase = createClient();
    if (!supabase) return;
    if (status === "cancelado") await cancelAppointment(supabase, id);
    else await updateAppointment(supabase, id, { status });
    setReloadKey((value) => value + 1);
  }

  async function markMissed(id: string) {
    const supabase = createClient();
    if (!supabase) return;
    try {
      await markNoShow(supabase, id);
      setReloadKey((value) => value + 1);
      toast("Falta marcada. Nada entrou no caixa.");
    } catch (caught) {
      setError(humanizeError(caught));
    }
  }
}

function bookedLines(row: AppointmentRow, items: AppointmentItemRow[], services: ServiceRow[]) {
  const lines = items.filter((item) => item.appointment_id === row.id);
  if (lines.length > 0) return lines.map((item) => ({ name: item.name, priceCents: item.price_cents }));
  const service = services.find((item) => item.id === row.service_id);
  return [{ name: service?.name ?? "Atendimento", priceCents: row.price_cents }];
}

function CopyLink({ path }: { path: string }) {
  const toast = useToast();
  return (
    <Button
      type="button"
      variant="secondary"
      onClick={() => {
        const url = `${window.location.origin}${path}`;
        void navigator.clipboard.writeText(url).then(
          () => toast("Link copiado."),
          () => toast("Não foi possível copiar. O link está em Ajustes."),
        );
      }}
    >
      Copiar link
    </Button>
  );
}

function DayCash({
  day,
  isToday,
  slug,
  cents,
  open,
  onClose,
}: {
  day: string;
  isToday: boolean;
  slug: string | null;
  cents: number;
  open: boolean;
  onClose: () => void;
}) {
  const link = slug ? `/b/${slug}` : null;
  return (
    <Card className="mb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-text-secondary">{isToday ? "Hoje" : formatDayLabel(day)}</p>
          <h2 className="mt-1 font-sans text-xl font-bold tracking-tight">Caixa do dia</h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-text-secondary">
            Soma do que já está pago neste dia. Fechar o caixa não lança de novo e não muda o financeiro.
          </p>
        </div>
        {link ? (
          <div className="flex flex-wrap gap-2">
            <Link href={link} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline">
              Link para a cliente
            </Link>
            <CopyLink path={link} />
          </div>
        ) : null}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <SigilaLock open={open} size={56} label={open ? "Caixa do dia aberto" : "Caixa do dia conferido"} />
        {open ? (
          <Button type="button" onClick={onClose}>
            Fechar o caixa
          </Button>
        ) : (
          <p className="font-sans text-3xl font-bold tracking-tight">
            <CountUp cents={cents} />
          </p>
        )}
      </div>
    </Card>
  );
}

function ReminderButton({
  appointment,
  phone,
  name,
  serviceName,
}: {
  appointment: AppointmentRow;
  phone: string;
  name: string;
  serviceName: string;
}) {
  const { profile } = useApp();
  const [link, setLink] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="mt-3">
      <Button
        variant="secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setDetail(null);
          const { buildReminderMessage } = await import("@/lib/whatsapp/sender");
          const { formatDateTime } = await import("@/lib/time");
          const message = buildReminderMessage({
            clientName: name,
            businessName: profile?.business_name || "o estúdio",
            serviceName,
            whenLabel: formatDateTime(appointment.starts_at),
          });
          const response = await fetch("/api/lembretes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ appointmentId: appointment.id, phone, message }),
          });
          const body = (await response.json()) as { waLink?: string; detail?: string; error?: string; status?: string };
          setBusy(false);
          if (!response.ok) {
            setDetail(body.error ?? "Não consegui preparar o lembrete.");
            return;
          }
          setLink(body.waLink ?? null);
          setDetail(
            body.status === "enviado"
              ? "Enviado pela API oficial do WhatsApp."
              : body.detail ?? "Abra o WhatsApp para enviar você mesma.",
          );
        }}
      >
        {busy ? "Preparando…" : "Lembrete no WhatsApp"}
      </Button>
      {detail ? <p className="mt-2 text-sm text-ink-soft">{detail}</p> : null}
      {link ? (
        <a className="mt-1 inline-block text-sm underline" href={link} target="_blank" rel="noreferrer">
          Abrir conversa
        </a>
      ) : null}
    </div>
  );
}

function AppointmentDialog({
  open,
  day,
  editing,
  services,
  clients,
  openedClients,
  aesKey,
  userId,
  initialNotes,
  onClose,
  onSaved,
}: {
  open: boolean;
  day: string;
  editing: AppointmentRow | null;
  services: ServiceRow[];
  clients: ClientRow[];
  openedClients: Map<string, ClientSensitive>;
  aesKey: CryptoKey;
  userId: string;
  initialNotes: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [serviceId, setServiceId] = useState(editing?.service_id ?? services[0]?.id ?? "");
  const [clientId, setClientId] = useState(editing?.client_id ?? "new");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(day);
  const [time, setTime] = useState("09:00");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setServiceId(editing?.service_id ?? services[0]?.id ?? "");
    setClientId(editing?.client_id ?? "new");
    setNotes(initialNotes);
    setName("");
    setPhone("");
    setError(null);
    if (editing) {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date(editing.starts_at));
      setTime(parts);
      const wallDate = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(editing.starts_at));
      setDate(wallDate);
    } else {
      setDate(day);
      setTime("09:00");
    }
    // services fica de fora: um array novo a cada render zeraria o que a pessoa está digitando.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, day, initialNotes]);

  return (
    <Modal open={open} title={editing ? "Editar horário" : "Novo horário"} onClose={onClose}>
      <form
        className="grid gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const service = services.find((item) => item.id === serviceId);
          if (!service) {
            setError("Escolha um serviço.");
            return;
          }
          setBusy(true);
          setError(null);
          try {
            const supabase = createClient();
            if (!supabase) throw new Error("Supabase não configurado.");
            let nextClientId = clientId === "new" ? null : clientId;
            let contactName = name.trim();
            let contactPhone = phone.trim();
            if (clientId === "new") {
              if (!contactName) throw new Error("Diga o nome da cliente.");
              const cipher = await encryptJson(aesKey, {
                ...emptyClient(),
                name: contactName,
                phone: contactPhone,
              });
              const created = await insertClient(supabase, {
                professionalId: userId,
                ciphertextB64: cipher.ciphertextB64,
                ivB64: cipher.ivB64,
              });
              nextClientId = created.id as string;
            } else {
              const known = openedClients.get(clientId);
              contactName = known?.name ?? contactName;
              contactPhone = known?.phone ?? contactPhone;
            }
            const contact = await encryptJson(aesKey, { name: contactName, phone: contactPhone });
            const notesCipher = notes.trim() ? await encryptJson(aesKey, notes.trim()) : null;
            const start = zonedWallTimeToUtc(date, time);
            const end = new Date(start.getTime() + service.duration_minutes * 60_000);
            if (editing) {
              await updateAppointment(supabase, editing.id, {
                client_id: nextClientId,
                service_id: service.id,
                starts_at: start.toISOString(),
                ends_at: end.toISOString(),
                price_cents: service.price_cents,
                material_cost_cents: service.material_cost_cents,
                contact_scheme: "aes",
                contact_ciphertext: contact.ciphertextB64,
                contact_iv: contact.ivB64,
                contact_wrapped_key: null,
                notes_ciphertext: notesCipher?.ciphertextB64 ?? null,
                notes_iv: notesCipher?.ivB64 ?? null,
                buffer_minutes: service.buffer_minutes ?? 0,
              });
              await supabase
                .from("payments")
                .update({ amount_cents: service.price_cents })
                .eq("appointment_id", editing.id)
                .eq("status", "pendente")
                .is("method", null);
            } else {
              const existing = await supabase
                .from("appointments")
                .select("id", { count: "exact", head: true })
                .eq("professional_id", userId);
              await createAppointment(supabase, {
                professionalId: userId,
                clientId: nextClientId,
                serviceId: service.id,
                startsAt: start.toISOString(),
                endsAt: end.toISOString(),
                priceCents: service.price_cents,
                materialCostCents: service.material_cost_cents,
                contactCipher: contact,
                notesCipher,
                bufferMinutes: service.buffer_minutes ?? 0,
              });
              if ((existing.count ?? 0) === 0) track("primeiro_atendimento");
            }
            onSaved();
          } catch (caught) {
            setError(humanizeError(caught));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Serviço">
          <Select value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
            {services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} · {formatBRL(service.price_cents)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Cliente">
          <Select value={clientId} onChange={(event) => setClientId(event.target.value)}>
            <option value="new">Nova cliente</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {openedClients.get(client.id)?.name || "Ficha"}
              </option>
            ))}
          </Select>
        </Field>
        {clientId === "new" ? (
          <>
            <Field label="Nome">
              <TextInput value={name} onChange={(event) => setName(event.target.value)} required />
            </Field>
            <Field label="WhatsApp">
              <TextInput value={phone} onChange={(event) => setPhone(event.target.value)} />
            </Field>
          </>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Dia">
            <TextInput type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </Field>
          <Field label="Hora">
            <TextInput type="time" value={time} onChange={(event) => setTime(event.target.value)} required />
          </Field>
        </div>
        <Field label="Anotação do horário" hint="Também fica cifrada.">
          <TextArea value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Fechar
          </Button>
          <Button type="submit" disabled={busy || services.length === 0}>
            {busy ? "Salvando…" : "Salvar"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
