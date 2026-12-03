"use client";

import { useEffect, useState } from "react";
import { useOptionalApp } from "@/components/app-provider";
import { Button, Card } from "@/components/ui";
import { servicePublicUrl } from "@/lib/booking/selection";
import { openContact } from "@/lib/crypto/records";
import { listAppointments, listRetouchNudges, listServices, saveRetouchNudge } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { bookingPhoneKey } from "@/lib/privacy/phone-hash";
import { retouchReminders, type RetouchVisit } from "@/lib/retention/retouch";
import { createClient } from "@/lib/supabase/client";
import { calendarDay } from "@/lib/clinical";
import { todayInputValue } from "@/lib/time";
import type { AppointmentRow, ServiceRow } from "@/lib/types";
import { buildRetouchInvite, buildWaMeLink } from "@/lib/whatsapp/sender";

type Item = {
  id: string;
  name: string;
  phone: string;
  serviceName: string;
  dueOn: string;
  waLink: string | null;
};

export function RetouchReminders({ previewItems }: { previewItems?: Item[] }) {
  const app = useOptionalApp();
  const userId = previewItems ? null : (app?.userId ?? null);
  const vault = app?.vault;
  const profile = app?.profile ?? null;
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void (async () => {
      try {
        const [appointments, services, nudges] = await Promise.all([
          listAppointments(supabase, userId),
          listServices(supabase, userId),
          listRetouchNudges(supabase, userId),
        ]);
        if (cancelled) return;
        const rows = appointments as AppointmentRow[];
        const catalog = services as ServiceRow[];
        const names = new Map<string, { name: string; phone: string }>();
        if (vault?.status === "unlocked") {
          for (const row of rows) {
            try {
              const contact = await openContact(vault, row);
              names.set(row.id, { name: contact?.name || "Sem nome", phone: contact?.phone || "" });
            } catch {
              names.set(row.id, { name: "Não foi possível abrir", phone: "" });
            }
          }
        }
        const visits: RetouchVisit[] = rows.map((row) => {
          const service = catalog.find((item) => item.id === row.service_id);
          const opened = names.get(row.id);
          return {
            id: row.id,
            clientId: row.client_id,
            phoneKey: bookingPhoneKey(opened?.phone ?? ""),
            serviceId: row.service_id,
            serviceName: service?.name ?? "Serviço",
            startsOn: calendarDay(row.starts_at),
            status: row.status,
            retouchDays: service?.dias_retoque ?? null,
          };
        });
        const due = retouchReminders({
          today: todayInputValue(),
          visits,
          dismissedIds: new Set(nudges.map((row) => row.appointment_id)),
        });
        const origin = window.location.origin;
        const slug = profile?.slug;
        setItems(
          due.map((item) => {
            const opened = names.get(item.appointmentId);
            const service = catalog.find((row) => row.id === item.serviceId);
            const url =
              slug && item.serviceId
                ? servicePublicUrl(origin, slug, service?.public_slug || item.serviceId)
                : "";
            const message = buildRetouchInvite({
              clientName: opened?.name || "",
              businessName: profile?.business_name || "o estúdio",
              serviceName: item.serviceName,
              url: url || "o link do estúdio",
            });
            return {
              id: item.appointmentId,
              name: vault?.status === "unlocked" ? opened?.name || "Sem nome" : "Ficha protegida",
              phone: opened?.phone ?? "",
              serviceName: item.serviceName,
              dueOn: item.dueOn,
              waLink: opened?.phone && url ? buildWaMeLink(opened.phone, message) : null,
            };
          }),
        );
        setError(null);
      } catch (caught) {
        if (!cancelled) setError(humanizeError(caught));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, vault, profile?.slug, profile?.business_name]);

  const shown = previewItems ?? items;

  async function mark(id: string, status: "enviado" | "dispensado") {
    if (previewItems) {
      setItems(shown.filter((item) => item.id !== id));
      return;
    }
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    try {
      await saveRetouchNudge(supabase, userId, id, status);
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (caught) {
      setError(humanizeError(caught));
    }
  }

  return (
    <Card>
      <h2 className="font-sans text-2xl font-bold tracking-tight">Retoques e retornos</h2>
      <p className="mt-1 text-sm leading-6 text-ink-soft">
        Quem concluiu o serviço, chegou no prazo e ainda não tem horário marcado.
      </p>
      {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      {shown.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">Nenhum retoque para chamar agora.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {shown.map((item) => (
            <li key={item.id} className="rounded-2xl border border-border px-4 py-3">
              <p className="font-medium">{item.name}</p>
              <p className="text-sm text-ink-soft">
                {item.serviceName} · desde {item.dueOn.split("-").reverse().join("/")}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {item.waLink ? (
                  <a
                    className="inline-flex min-h-11 items-center rounded-[40px] bg-primary px-4 text-sm font-semibold text-on-primary"
                    href={item.waLink}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Convidar no WhatsApp
                  </a>
                ) : (
                  <p className="text-xs text-ink-soft">Abra o cofre para chamar no WhatsApp.</p>
                )}
                <Button type="button" variant="ghost" onClick={() => void mark(item.id, "enviado")}>
                  Enviado
                </Button>
                <Button type="button" variant="ghost" onClick={() => void mark(item.id, "dispensado")}>
                  Dispensar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
