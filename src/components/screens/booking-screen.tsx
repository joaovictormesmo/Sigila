"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { Banner, Button, Field, Skeleton, TextInput } from "@/components/ui";
import { freeSlots } from "@/lib/agenda/slots";
import { professionLabel } from "@/lib/constants";
import { hybridEncrypt, importPublicKeyFromSpkiB64 } from "@/lib/crypto/vault";
import { bookPublic, fetchPublicProfessional } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { formatBRL } from "@/lib/money";
import { buildWaMeLink } from "@/lib/whatsapp/sender";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";
import { addCalendarDays, formatDayLabel, formatTime, todayInputValue } from "@/lib/time";
import { parseWorkHours, workHoursForDate } from "@/lib/work-hours";

type PublicService = {
  id: string;
  name: string;
  duration_minutes: number;
  price_cents: number;
};

type PublicPayload = {
  business_name: string;
  profession: string | null;
  phone: string | null;
  work_hours: unknown;
  public_key_spki: string;
  services: PublicService[];
  busy: Array<{ starts_at: string; ends_at: string }>;
};

export function BookingScreen({ slug }: { slug: string }) {
  const [payload, setPayload] = useState<PublicPayload | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [day, setDay] = useState(todayInputValue());
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ service: string; when: string; name: string } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setError(SUPABASE_SETUP_MESSAGE);
      return;
    }
    let cancelled = false;
    void fetchPublicProfessional(supabase, slug)
      .then((data) => {
        if (cancelled) return;
        if (!data) {
          setMissing(true);
          return;
        }
        const parsed = data as PublicPayload;
        setPayload(parsed);
        setServiceId(parsed.services[0]?.id ?? null);
        document.title = `Agendar · ${parsed.business_name}`;
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error && !payload) {
    return (
      <main className="mx-auto max-w-lg px-4 py-10">
        <Logo />
        <h1 className="mt-6 font-sans text-3xl font-bold tracking-tight">Não foi possível abrir o link</h1>
        <div className="mt-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      </main>
    );
  }
  if (missing) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <Logo />
        <h1 className="mt-6 font-sans text-4xl font-bold tracking-tight">Link indisponível</h1>
        <p className="mt-2 text-sm text-ink-soft">Este estúdio não está recebendo agendamentos.</p>
      </main>
    );
  }
  if (!payload || done) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <Logo />
        {done ? (
          <>
            <h1 className="mt-6 font-sans text-3xl font-bold tracking-tight">Horário pedido</h1>
            <p className="mt-3 text-base leading-7">
              {done.service} em {done.when}. O estúdio vê o pedido na agenda. Guarde esta tela se
              quiser lembrar.
            </p>
            {payload?.phone ? (
              <a
                className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-4 font-semibold text-on-primary"
                href={buildWaMeLink(
                  payload.phone,
                  `Oi! Pedi um horário de ${done.service} em ${done.when}. Meu nome é ${done.name}.`,
                )}
              >
                Confirmar pelo WhatsApp
              </a>
            ) : null}
          </>
        ) : (
          <div className="mt-6 grid gap-3" aria-busy="true" aria-label="Carregando horários">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        )}
      </main>
    );
  }

  const service = payload.services.find((item) => item.id === serviceId) ?? null;
  const hours = parseWorkHours(payload.work_hours);
  const closed = workHoursForDate(hours, day).length === 0;
  const slots = service
    ? freeSlots({
        day,
        durationMinutes: service.duration_minutes,
        workHours: hours,
        busy: payload.busy.map((item) => ({ startsAt: item.starts_at, endsAt: item.ends_at })),
      })
    : [];
  const days = Array.from({ length: 14 }, (_, index) => addCalendarDays(todayInputValue(), index));

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <Logo />
      <p className="mt-6 text-xs uppercase tracking-[0.16em] text-clay-deep">
        {professionLabel(payload.profession)}
      </p>
      <h1 className="font-sans text-4xl font-bold tracking-tight">{payload.business_name}</h1>
      <p className="mt-2 text-sm text-ink-soft">Escolha o serviço, o dia e um horário livre.</p>
      {error ? (
        <div className="mt-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <div className="mt-6 grid gap-2">
        {payload.services.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setServiceId(item.id);
              setSlot(null);
            }}
            aria-pressed={item.id === serviceId}
            className={`min-h-16 rounded-2xl border px-4 py-3 text-left ${
              item.id === serviceId ? "border-sage bg-surface" : "border-line bg-card"
            }`}
          >
            <span className="font-medium">{item.name}</span>
            <span className="mt-1 block text-sm text-ink-soft">
              {item.duration_minutes} min · {formatBRL(item.price_cents)}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-6 flex snap-x gap-2 overflow-x-auto pb-2">
        {days.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setDay(item);
              setSlot(null);
            }}
            aria-pressed={item === day}
            className={`inline-flex min-h-11 shrink-0 snap-start items-center rounded-2xl px-3 text-base ${item === day ? "bg-primary text-on-primary" : "bg-card"}`}
          >
            {formatDayLabel(item).split(",")[0]}
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm capitalize text-ink-soft">{formatDayLabel(day)}</p>
      {closed ? <p className="mt-4 text-sm">Fechado neste dia.</p> : null}
      {!closed && slots.length === 0 ? <p className="mt-4 text-sm">Nenhum horário livre neste dia.</p> : null}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {slots.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setSlot(item)}
            aria-pressed={item === slot}
            className={`min-h-11 rounded-xl text-base ${item === slot ? "bg-primary text-on-primary" : "bg-card"}`}
          >
            {formatTime(item)}
          </button>
        ))}
      </div>
      <form
        className="mt-6 grid gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!service || !slot) {
            setError("Escolha um serviço e um horário.");
            return;
          }
          setBusy(true);
          setError(null);
          try {
            const supabase = createClient();
            if (!supabase) throw new Error(SUPABASE_SETUP_MESSAGE);
            const publicKey = await importPublicKeyFromSpkiB64(payload.public_key_spki);
            const envelope = await hybridEncrypt(publicKey, {
              name: name.trim(),
              phone: phone.trim(),
              email: email.trim(),
            });
            await bookPublic(supabase, {
              slug,
              serviceId: service.id,
              startsAt: slot,
              ciphertextB64: envelope.ciphertextB64,
              ivB64: envelope.ivB64,
              wrappedKeyB64: envelope.wrappedKeyB64,
            });
            setDone({
              service: service.name,
              when: `${formatDayLabel(day)} às ${formatTime(slot)}`,
              name: name.trim(),
            });
          } catch (caught) {
            setError(humanizeError(caught));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Seu nome">
          <TextInput required value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="WhatsApp">
          <TextInput required value={phone} onChange={(event) => setPhone(event.target.value)} />
        </Field>
        <Field label="E-mail (opcional)">
          <TextInput type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </Field>
        <Button type="submit" disabled={busy || !slot} aria-describedby={slot ? undefined : "escolha-horario"}>
          {busy ? "Enviando…" : "Pedir horário"}
        </Button>
        {!slot ? (
          <p id="escolha-horario" className="text-sm text-text-secondary">
            Escolha um horário livre para enviar o pedido.
          </p>
        ) : null}
        <p className="text-xs leading-5 text-ink-soft">
          Seu nome, WhatsApp e e-mail são cifrados neste aparelho antes de serem enviados. Quem
          decide sobre esses dados é o estúdio com quem você está agendando. O Sigila guarda o
          pedido já cifrado e não lê o conteúdo. Leia a{" "}
          <Link href="/privacidade" className="underline">
            Política de Privacidade
          </Link>
          .
        </p>
      </form>
    </main>
  );
}
