"use client";

import { useMemo, useState } from "react";
import { DayStrip, SlotGrid } from "@/components/booking/slot-picker";
import { Logo } from "@/components/logo";
import { Banner, Button } from "@/components/ui";
import { bookableDays, freeSlots } from "@/lib/agenda/slots";
import type { ManagedBooking } from "@/lib/booking/public";
import { cancelManagedBooking, rescheduleManagedBooking } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { formatBRL } from "@/lib/money";
import { buildWaMeLink, buildWaShareLink } from "@/lib/whatsapp/sender";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";
import { formatDayLabel, formatDuration, formatTime, todayInputValue, toDateInput, zonedParts } from "@/lib/time";
import { parseWorkHours, workHoursForDate } from "@/lib/work-hours";

export function ManageBookingFlow({
  slug,
  token,
  booking,
  preview = false,
}: {
  slug: string;
  token: string;
  booking: ManagedBooking;
  preview?: boolean;
}) {
  const [current, setCurrent] = useState(booking);
  const [mode, setMode] = useState<"view" | "move" | "cancel">("view");
  const [day, setDay] = useState(todayInputValue());
  const [slot, setSlot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelled, setCancelled] = useState(current.status === "cancelado");

  const hours = useMemo(() => parseWorkHours(current.workHours), [current.workHours]);
  const days = useMemo(
    () => bookableDays(new Date(), current.horizonDays, current.timezone),
    [current.horizonDays, current.timezone],
  );
  const closed = workHoursForDate(hours, day).length === 0;
  const slots = useMemo(
    () =>
      freeSlots({
        day,
        durationMinutes: current.durationMinutes,
        bufferMinutes: current.bufferMinutes,
        workHours: hours,
        busy: current.busy,
        now: new Date(),
        timeZone: current.timezone,
        minNoticeMinutes: current.minNoticeMinutes,
        horizonDays: current.horizonDays,
      }),
    [current, day, hours],
  );

  const when = `${formatDayLabel(dayFromIso(current.startsAt, current.timezone))} às ${formatTime(current.startsAt, current.timezone)}`;
  const talk =
    `Oi! Preciso falar sobre meu horário em ${current.businessName}, ${when}.`;
  const whats = current.phone ? buildWaMeLink(current.phone, talk) : buildWaShareLink(talk);

  return (
    <main className="mx-auto max-w-lg px-5 py-10">
      <Logo />
      <p className="mt-8 text-xs font-medium uppercase tracking-[0.16em] text-clay-deep">{current.businessName}</p>
      <h1 className="mt-2 font-sans text-4xl font-bold tracking-tight">
        {cancelled ? "Horário cancelado" : "Sua reserva"}
      </h1>
      {error ? (
        <div className="mt-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <div className="mt-6 rounded-3xl border border-line bg-card p-4">
        <ul className="grid gap-2">
          {current.lines.map((line) => (
            <li key={`${line.kind}-${line.name}`} className="flex justify-between gap-3 text-sm">
              <span>{line.name}</span>
              <span>{formatBRL(line.priceCents)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-line pt-3 text-sm capitalize">{when}</p>
        <p className="mt-1 font-semibold">
          {formatDuration(current.durationMinutes)} · {formatBRL(current.priceCents)}
        </p>
      </div>
      {current.importantNotes.trim() ? (
        <div className="mt-4 rounded-3xl border border-line bg-surface p-4">
          <h2 className="font-sans text-xl font-bold tracking-tight">Importante saber</h2>
          <p className="mt-2 text-sm leading-6 whitespace-pre-wrap">{current.importantNotes}</p>
        </div>
      ) : null}
      {current.cancellationPolicy.trim() ? (
        <p className="mt-4 text-sm leading-6 text-ink-soft whitespace-pre-wrap">{current.cancellationPolicy}</p>
      ) : null}

      {cancelled ? (
        <p className="mt-6 text-sm leading-6">Este horário foi cancelado. Se quiser outro, fale no WhatsApp.</p>
      ) : current.status === "concluido" ? (
        <p className="mt-6 text-sm leading-6">Este atendimento já foi concluído.</p>
      ) : current.canChange ? (
        <div className="mt-6 grid gap-3">
          {mode === "view" ? (
            <>
              <Button type="button" onClick={() => setMode("move")}>
                Remarcar
              </Button>
              <Button type="button" variant="secondary" onClick={() => setMode("cancel")}>
                Cancelar horário
              </Button>
            </>
          ) : null}
          {mode === "cancel" ? (
            <div className="rounded-3xl border border-line p-4">
              <p className="text-sm leading-6">Cancelar este horário? A vaga volta para a agenda.</p>
              <div className="mt-3 flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setMode("view")}>
                  Voltar
                </Button>
                <Button type="button" variant="danger" disabled={busy} onClick={() => void cancel()}>
                  {busy ? "Cancelando…" : "Confirmar cancelamento"}
                </Button>
              </div>
            </div>
          ) : null}
          {mode === "move" ? (
            <div>
              <DayStrip
                days={days}
                day={day}
                onPick={(next) => {
                  setDay(next);
                  setSlot(null);
                }}
              />
              <p className="mt-3 text-sm text-ink-soft">{formatDayLabel(day)}</p>
              {closed ? <p className="mt-4 text-sm">Fechado neste dia.</p> : null}
              {!closed && slots.length === 0 ? <p className="mt-4 text-sm">Nenhum horário livre neste dia.</p> : null}
              <div className="mt-3">
                <SlotGrid slots={slots} slot={slot} onPick={setSlot} />
              </div>
              <div className="mt-4 flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setMode("view")}>
                  Voltar
                </Button>
                <Button type="button" disabled={!slot || busy} onClick={() => void move()}>
                  {busy ? "Salvando…" : "Confirmar novo horário"}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
          <p className="text-sm leading-6">
            O prazo para remarcar ou cancelar por aqui já passou. Fale com {current.businessName} no WhatsApp.
          </p>
          <a
            className="inline-flex min-h-11 items-center justify-center rounded-[40px] bg-primary px-4 font-semibold text-on-primary"
            href={whats}
            target="_blank"
            rel="noreferrer"
          >
            Falar no WhatsApp
          </a>
        </div>
      )}
      {preview ? <p className="mt-6 text-xs text-ink-soft">Prévia local. Nada é gravado.</p> : null}
    </main>
  );

  async function cancel() {
    setBusy(true);
    setError(null);
    try {
      if (!preview) {
        const supabase = createClient();
        if (!supabase) throw new Error(SUPABASE_SETUP_MESSAGE);
        await cancelManagedBooking(supabase, slug, token);
      }
      setCancelled(true);
      setCurrent((value) => ({ ...value, status: "cancelado", canChange: false }));
      setMode("view");
    } catch (caught) {
      setError(humanizeError(caught));
    } finally {
      setBusy(false);
    }
  }

  async function move() {
    if (!slot) return;
    setBusy(true);
    setError(null);
    try {
      if (!preview) {
        const supabase = createClient();
        if (!supabase) throw new Error(SUPABASE_SETUP_MESSAGE);
        await rescheduleManagedBooking(supabase, slug, token, slot);
      }
      const start = new Date(slot);
      const end = new Date(start.getTime() + current.durationMinutes * 60_000);
      setCurrent((value) => ({
        ...value,
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
      }));
      setMode("view");
      setSlot(null);
    } catch (caught) {
      setError(humanizeError(caught));
    } finally {
      setBusy(false);
    }
  }
}

function dayFromIso(iso: string, timeZone: string): string {
  const parts = zonedParts(new Date(iso), timeZone);
  return toDateInput(parts.year, parts.month, parts.day);
}
