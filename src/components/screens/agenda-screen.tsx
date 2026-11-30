"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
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
  TextArea,
  TextInput,
} from "@/components/ui";
import { APPOINTMENT_STATUS, PAYMENT_METHODS, type PaymentMethod } from "@/lib/constants";
import { openClient, openContact, openNotes, type ClientSensitive } from "@/lib/crypto/records";
import { encryptJson } from "@/lib/crypto/vault";
import {
  applyPaymentMethod,
  cancelAppointment,
  createAppointment,
  insertClient,
  listAppointments,
  listClients,
  listPayments,
  listServices,
  updateAppointment,
} from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { formatBRL } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import type { AppointmentRow, ClientRow, PaymentRow, ServiceRow } from "@/lib/types";
import {
  addCalendarDays,
  formatDayLabel,
  formatTime,
  todayInputValue,
  zonedDayBounds,
  zonedWallTimeToUtc,
} from "@/lib/time";

type Opened = { name: string; phone: string; notes: string };

export function AgendaScreen() {
  const { userId, vault } = useApp();
  const [day, setDay] = useState(todayInputValue());
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [openedClients, setOpenedClients] = useState<Map<string, ClientSensitive>>(new Map());
  const [openedAppointments, setOpenedAppointments] = useState<Map<string, Opened>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<AppointmentRow | "new" | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    const bounds = zonedDayBounds(day);
    let cancelled = false;
    void (async () => {
      try {
        const [nextAppointments, nextServices, nextClients, nextPayments] = await Promise.all([
          listAppointments(supabase, userId, bounds.startIso, bounds.endIso),
          listServices(supabase, userId),
          listClients(supabase, userId),
          listPayments(supabase, userId),
        ]);
        if (cancelled) return;
        setAppointments(nextAppointments as AppointmentRow[]);
        setServices(nextServices as ServiceRow[]);
        setClients(nextClients as ClientRow[]);
        setPayments(nextPayments as PaymentRow[]);
      } catch (caught) {
        if (!cancelled) setError(humanizeError(caught));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, day, reloadKey]);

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
          clientMap.set(row.id, {
            name: "Não foi possível abrir",
            phone: "",
            email: "",
            birthdate: "",
            address: "",
            notes: "",
          });
        }
      }
      const appointmentMap = new Map<string, Opened>();
      for (const row of appointments) {
        let name = "Protegido";
        let phone = "";
        try {
          const contact = await openContact(keys, row);
          if (contact?.name) name = contact.name;
          if (contact?.phone) phone = contact.phone;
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
        appointmentMap.set(row.id, { name, phone, notes });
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

  return (
    <div>
      <PageHeader
        title="Agenda"
        lede={formatDayLabel(day)}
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
            Novo horário
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setDay(addCalendarDays(day, -1))}>
          Dia anterior
        </Button>
        <Button variant="secondary" onClick={() => setDay(todayInputValue())}>
          Hoje
        </Button>
        <Button variant="secondary" onClick={() => setDay(addCalendarDays(day, 1))}>
          Próximo dia
        </Button>
        <TextInput type="date" className="max-w-44" value={day} onChange={(event) => setDay(event.target.value)} />
      </div>
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      {appointments.length === 0 ? (
        <EmptyState title="Dia livre">Nenhum atendimento neste dia.</EmptyState>
      ) : (
        <div className="grid gap-3">
          {appointments.map((row) => {
            const service = services.find((item) => item.id === row.service_id);
            const opened = openedAppointments.get(row.id);
            const payment = payments.find((item) => item.appointment_id === row.id);
            return (
              <Card key={row.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-ink-soft">
                      {formatTime(row.starts_at)} – {formatTime(row.ends_at)} · {APPOINTMENT_STATUS[row.status]}
                    </p>
                    <h2 className="font-serif text-2xl">
                      {unlocked ? opened?.name || "Sem nome" : "Ficha protegida"}
                    </h2>
                    <p className="text-sm text-ink-soft">
                      {service?.name ?? "Serviço removido"} · {formatBRL(row.price_cents)}
                      {payment?.method ? ` · ${PAYMENT_METHODS[payment.method]}` : ""}
                      {payment?.status === "pago" ? " · pago" : ""}
                      {payment?.status === "pendente" && payment.method === "fiado" ? " · a receber" : ""}
                    </p>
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
                    {row.status === "agendado" ? (
                      <Button
                        variant="ghost"
                        onClick={() =>
                          void changeStatus(row.id, "concluido").catch((caught) => setError(humanizeError(caught)))
                        }
                      >
                        Concluir
                      </Button>
                    ) : null}
                    {row.status !== "cancelado" ? (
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
                {payment && payment.status === "pendente" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(["pix", "cartao", "dinheiro", "fiado"] as const).map((method) => (
                      <Button
                        key={method}
                        variant={method === "fiado" ? "secondary" : "primary"}
                        onClick={() =>
                          void pay(payment, method).catch((caught) => setError(humanizeError(caught)))
                        }
                      >
                        {PAYMENT_METHODS[method]}
                      </Button>
                    ))}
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
    </div>
  );

  async function changeStatus(id: string, status: AppointmentRow["status"]) {
    const supabase = createClient();
    if (!supabase) return;
    if (status === "cancelado") await cancelAppointment(supabase, id);
    else await updateAppointment(supabase, id, { status });
    setReloadKey((value) => value + 1);
  }

  async function pay(payment: PaymentRow, method: PaymentMethod) {
    const supabase = createClient();
    if (!supabase) return;
    await applyPaymentMethod(supabase, payment, method);
    setReloadKey((value) => value + 1);
  }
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
                name: contactName,
                phone: contactPhone,
                email: "",
                birthdate: "",
                address: "",
                notes: "",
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
              });
              await supabase
                .from("payments")
                .update({ amount_cents: service.price_cents })
                .eq("appointment_id", editing.id)
                .eq("status", "pendente");
            } else {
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
              });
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
