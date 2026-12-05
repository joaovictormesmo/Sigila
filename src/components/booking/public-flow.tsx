"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DayStrip, SlotGrid } from "@/components/booking/slot-picker";
import { Logo } from "@/components/logo";
import { Banner, Button, Field, TextArea, TextInput } from "@/components/ui";
import { bookableDays, freeSlots } from "@/lib/agenda/slots";
import { clientGivenName } from "@/lib/booking/given-name";
import { postPublicBooking } from "@/lib/booking/public-api";
import { isClientPhone, type PublicStudio } from "@/lib/booking/public";
import {
  intakeLink,
  intakeServiceSlug,
  selectionRecommendsPatch,
  selectionRequiresAnamnesis,
} from "@/lib/clinical";
import {
  groupByCategory,
  manageBookingUrl,
  quoteVisit,
  serviceFromDuration,
  serviceFromPrice,
  type ServicePick,
} from "@/lib/booking/selection";
import { professionLabel } from "@/lib/constants";
import { hybridEncrypt, importPublicKeyFromSpkiB64 } from "@/lib/crypto/vault";
import { publicBookingOpen } from "@/lib/data/queries";
import { hashBookingPhone } from "@/lib/privacy/phone-hash";
import { humanizeError } from "@/lib/errors";
import { formatBRL } from "@/lib/money";
import { buildBookingConfirmation, buildWaMeLink, buildWaShareLink } from "@/lib/whatsapp/sender";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";
import { formatDayLabel, formatDuration, formatTime, todayInputValue } from "@/lib/time";
import { parseWorkHours, workHoursForDate } from "@/lib/work-hours";

const STEPS = ["Serviços", "Horário", "Revisão"] as const;

export function PublicBookingFlow({
  slug,
  studio,
  serviceSlug,
  preview = false,
  startStep = 1,
  startPicks,
  startDay,
  startSlot,
}: {
  slug: string;
  studio: PublicStudio;
  serviceSlug?: string | null;
  preview?: boolean;
  startStep?: 1 | 2 | 3;
  startPicks?: ServicePick[];
  startDay?: string;
  startSlot?: string | null;
}) {
  const linked = studio.services.find((service) => service.publicSlug === serviceSlug || service.id === serviceSlug) ?? null;
  const [step, setStep] = useState<1 | 2 | 3>(startStep);
  const [filter, setFilter] = useState<string>("Todas");
  const [picks, setPicks] = useState<ServicePick[]>(() => startPicks ?? initialPicks(linked));
  const [openId, setOpenId] = useState<string | null>(linked?.id ?? startPicks?.[0]?.serviceId ?? null);
  const [day, setDay] = useState(startDay ?? todayInputValue());
  const [slot, setSlot] = useState<string | null>(startSlot ?? null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [held, setHeld] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ when: string; manageUrl: string; message: string; intakeUrl: string | null } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);

  const quote = useMemo(() => quoteVisit(studio.services, picks), [studio.services, picks]);
  const hours = useMemo(() => parseWorkHours(studio.workHours), [studio.workHours]);
  const days = useMemo(() => bookableDays(new Date(), studio.horizonDays, studio.timezone), [studio.horizonDays, studio.timezone]);
  const closed = workHoursForDate(hours, day).length === 0;
  const slots = useMemo(
    () =>
      quote.ok
        ? freeSlots({
            day,
            durationMinutes: quote.durationMinutes,
            bufferMinutes: quote.bufferMinutes,
            workHours: hours,
            busy: studio.busy,
            now: new Date(),
            timeZone: studio.timezone,
            minNoticeMinutes: studio.minNoticeMinutes,
            horizonDays: studio.horizonDays,
          })
        : [],
    [quote, day, hours, studio],
  );

  useEffect(() => {
    if (!days.includes(day)) setDay(days[0] ?? todayInputValue());
  }, [days, day]);

  useEffect(() => {
    if (slot && !slots.includes(slot)) setSlot(null);
  }, [slot, slots]);

  const categories = ["Todas", ...groupByCategory(studio.services).map((group) => group.category)];
  const visible = filter === "Todas" ? studio.services : studio.services.filter((service) => service.category === filter);
  const groups = groupByCategory(visible);

  if (done) {
    const href = studio.phone ? buildWaMeLink(studio.phone, done.message) : buildWaShareLink(done.message);
    return (
      <main className="mx-auto max-w-lg px-5 py-10">
        <Logo />
        <p className="mt-8 text-xs font-medium uppercase tracking-[0.16em] text-clay-deep">Pedido enviado</p>
        <h1 className="mt-2 font-sans text-4xl font-bold tracking-tight">Horário pedido</h1>
        <p className="mt-3 text-base leading-7 text-ink-soft">
          {quote.lines.map((line) => line.label).join(", ")} em {done.when}. Guarde o link para remarcar ou cancelar
          dentro do prazo.
        </p>
        {done.intakeUrl ? (
          <a
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-[40px] bg-primary px-4 font-semibold text-on-primary"
            href={done.intakeUrl}
          >
            Preencher ficha agora
          </a>
        ) : null}
        <div className="mt-6 rounded-3xl border border-line bg-card p-4">
          <p className="text-sm leading-6 break-all">{done.manageUrl}</p>
          <button
            type="button"
            className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-accent"
            onClick={() => {
              void navigator.clipboard.writeText(done.manageUrl).then(() => setCopied(true));
            }}
          >
            {copied ? "Link copiado" : "Copiar link da reserva"}
          </button>
        </div>
        <a
          className={`mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-[40px] px-4 font-semibold ${
            done.intakeUrl ? "border border-line bg-card text-text-primary" : "bg-primary text-on-primary"
          }`}
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          Abrir no WhatsApp
        </a>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-5 pt-8 pb-36">
      <Logo />
      {preview ? (
        <p className="mt-4 text-xs text-ink-soft">Prévia local. Nada é gravado.</p>
      ) : null}
      <p className="mt-6 text-xs font-medium uppercase tracking-[0.16em] text-clay-deep">
        {professionLabel(studio.profession)}
      </p>
      <h1 className="font-sans text-4xl font-bold tracking-tight">{studio.businessName}</h1>
      <ol className="relative mt-6 grid grid-cols-3" aria-label="Passos da reserva">
        <span className="absolute top-4 right-[16%] left-[16%] h-0.5 rounded-full bg-line" aria-hidden="true" />
        <span
          className="absolute top-4 left-[16%] h-0.5 rounded-full bg-primary"
          style={{ width: step === 1 ? "0%" : step === 2 ? "34%" : "68%" }}
          aria-hidden="true"
        />
        {STEPS.map((label, index) => {
          const number = (index + 1) as 1 | 2 | 3;
          const done = step > number;
          const current = step === number;
          return (
            <li key={label} className="relative flex flex-col items-center gap-2 text-center">
              <span
                className={
                  done
                    ? "grid h-8 w-8 place-items-center rounded-full bg-primary text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2px_4px_rgba(42,34,28,0.12)]"
                    : current
                      ? "grid h-8 w-8 place-items-center rounded-full border-2 border-primary bg-surface text-sm font-bold text-accent shadow-sm"
                      : "grid h-8 w-8 place-items-center rounded-full bg-well text-sm font-semibold text-text-faint shadow-[inset_2px_2px_4px_rgba(42,34,28,0.12),inset_-1px_-1px_2px_rgba(255,255,255,0.7)]"
                }
                aria-hidden="true"
              >
                {done ? "✓" : number}
              </span>
              <span className="sr-only">
                {label}
                {done ? ", concluído" : current ? ", atual" : ", pendente"}
              </span>
              <span
                className={`text-xs ${
                  current ? "rounded-full bg-surface px-2 py-1 font-semibold text-ink shadow-sm" : "text-text-secondary"
                }`}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
      {error ? (
        <div className="mt-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}

      {step === 1 ? (
        <section className="mt-6" aria-label="Serviços">
          <p className="text-sm leading-6 text-ink-soft">Escolha um ou mais. Se tiver opção, toque nela.</p>
          <div className="mt-4 flex snap-x gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Categorias">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={filter === category}
                onClick={() => setFilter(category)}
                className={`inline-flex min-h-11 shrink-0 snap-start items-center rounded-full border px-4 text-sm font-semibold transition-colors duration-200 ${
                  filter === category ? "border-transparent bg-primary text-on-primary" : "border-line bg-card"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          {groups.map((group) => (
            <div key={group.category} className="mt-6">
              <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-clay-deep">{group.category}</h2>
              <div className="mt-3 grid gap-3">
                {group.items.map((service) => {
                  const pick = picks.find((item) => item.serviceId === service.id) ?? null;
                  const selected = Boolean(pick);
                  const fromPrice = serviceFromPrice(service);
                  const open = openId === service.id || selected;
                  return (
                    <article
                      key={service.id}
                      className={`rounded-3xl border bg-card p-4 transition-colors duration-200 ${
                        selected ? "border-sage" : "border-line"
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setOpenId(service.id);
                          setPicks((current) => toggleService(current, service.id, service.variants.length > 0));
                          setError(null);
                        }}
                        className="flex min-h-11 w-full items-start justify-between gap-3 text-left"
                      >
                        <span>
                          <span className="block font-medium">{service.name}</span>
                          <span className="mt-1 block text-sm text-ink-soft">
                            {service.variants.length > 0 ? "a partir de " : ""}
                            {formatDuration(serviceFromDuration(service))} · {formatBRL(fromPrice)}
                          </span>
                        </span>
                        <span className="text-sm font-semibold text-accent">{selected ? "Na reserva" : "Adicionar"}</span>
                      </button>
                      {open && service.variants.length > 0 ? (
                        <div className="mt-3 grid gap-2" role="radiogroup" aria-label={`Opções de ${service.name}`}>
                          {service.variants.map((variant) => {
                            const checked = pick?.variantId === variant.id;
                            return (
                              <button
                                key={variant.id}
                                type="button"
                                role="radio"
                                aria-checked={checked}
                                onClick={() => {
                                  setPicks((current) =>
                                    upsertPick(current, {
                                      serviceId: service.id,
                                      variantId: variant.id,
                                      addonIds: current.find((item) => item.serviceId === service.id)?.addonIds ?? [],
                                    }),
                                  );
                                  setOpenId(service.id);
                                }}
                                className={`min-h-11 rounded-2xl border px-3 text-left text-sm transition-colors duration-200 ${
                                  checked ? "border-sage bg-surface" : "border-line"
                                }`}
                              >
                                <span className="font-medium">{variant.name}</span>
                                <span className="mt-0.5 block text-ink-soft">
                                  {formatDuration(variant.durationMinutes)} · {formatBRL(variant.priceCents)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                      {selected && service.addons.length > 0 ? (
                        <div className="mt-3 grid gap-2">
                          <p className="text-xs font-medium uppercase tracking-[0.16em] text-ink-soft">Extras</p>
                          {service.addons.map((addon) => {
                            const checked = pick?.addonIds.includes(addon.id) ?? false;
                            return (
                              <button
                                key={addon.id}
                                type="button"
                                aria-pressed={checked}
                                onClick={() =>
                                  setPicks((current) =>
                                    current.map((item) =>
                                      item.serviceId === service.id
                                        ? {
                                            ...item,
                                            addonIds: checked
                                              ? item.addonIds.filter((id) => id !== addon.id)
                                              : [...item.addonIds, addon.id],
                                          }
                                        : item,
                                    ),
                                  )
                                }
                                className={`min-h-11 rounded-2xl border px-3 text-left text-sm transition-colors duration-200 ${
                                  checked ? "border-sage bg-surface" : "border-line"
                                }`}
                              >
                                {addon.name}
                                <span className="mt-0.5 block text-ink-soft">
                                  +{formatDuration(addon.extraMinutes)} · {formatBRL(addon.priceCents)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {step === 2 ? (
        <section className="mt-6" aria-label="Horário">
          <p className="text-sm leading-6 text-ink-soft">
            {formatDuration(quote.durationMinutes)} neste atendimento. Escolha um horário livre.
          </p>
          <div className="mt-4">
            <DayStrip
              days={days}
              day={day}
              onPick={(next) => {
                setDay(next);
                setSlot(null);
              }}
            />
          </div>
          <p className="mt-3 text-sm text-ink-soft">{formatDayLabel(day)}</p>
          {closed ? <p className="mt-4 text-sm">Fechado neste dia.</p> : null}
          {!closed && slots.length === 0 ? <p className="mt-4 text-sm">Nenhum horário livre neste dia.</p> : null}
          <div className="mt-3">
            <SlotGrid slots={slots} slot={slot} onPick={setSlot} />
          </div>
        </section>
      ) : null}

      {step === 3 && slot ? (
        <section className="mt-6" aria-label="Revisão">
          <div className="rounded-3xl border border-line bg-card p-4">
            <ul className="grid gap-2">
              {quote.lines.map((line) => (
                <li key={line.key} className="flex items-start justify-between gap-3 text-sm">
                  <span>
                    {line.label}
                    <span className="mt-0.5 block text-ink-soft">{formatDuration(line.durationMinutes)}</span>
                  </span>
                  <span className="font-medium">{formatBRL(line.priceCents)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-sm">
              {formatDayLabel(day)} às {formatTime(slot)}
            </p>
            <p className="mt-1 font-semibold">
              {formatDuration(quote.durationMinutes)} · {formatBRL(quote.priceCents)}
            </p>
          </div>
          {selectionRecommendsPatch(studio.services, picks) ? (
            <div className="mt-4 rounded-3xl border border-line bg-surface p-4" role="note">
              <h2 className="font-sans text-xl font-bold tracking-tight">Importante</h2>
              <p className="mt-2 text-sm leading-6">
                Este procedimento recomenda teste de contato recente. O horário segue normalmente.
              </p>
            </div>
          ) : null}
          {studio.importantNotes.trim() ? (
            <div className="mt-4 rounded-3xl border border-line bg-surface p-4">
              <h2 className="font-sans text-xl font-bold tracking-tight">Importante saber</h2>
              <p className="mt-2 text-sm leading-6 whitespace-pre-wrap">{studio.importantNotes}</p>
            </div>
          ) : null}
          {studio.cancellationPolicy.trim() ? (
            <div className="mt-4">
              <h2 className="text-sm font-semibold">Cancelamento</h2>
              <p className="mt-1 text-sm leading-6 text-ink-soft whitespace-pre-wrap">{studio.cancellationPolicy}</p>
            </div>
          ) : null}
          <form
            className="mt-6 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void confirm();
            }}
          >
            <Field label="Seu nome">
              <TextInput required value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
            </Field>
            <Field label="WhatsApp">
              <TextInput
                required
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setHeld(false);
                }}
              />
            </Field>
            <Field label="Observação (opcional)">
              <TextArea value={note} maxLength={400} onChange={(event) => setNote(event.target.value)} />
            </Field>
            {held ? (
              <div className="rounded-3xl border border-line bg-surface p-4">
                <p className="text-sm leading-6">Para agendar, fale com o estúdio pelo WhatsApp.</p>
                {studio.phone ? (
                  <a
                    className="mt-3 inline-flex min-h-11 items-center rounded-full bg-primary px-4 font-semibold text-on-primary"
                    href={buildWaMeLink(studio.phone, "Oi! Quero marcar um horário.")}
                  >
                    Chamar no WhatsApp
                  </a>
                ) : null}
              </div>
            ) : null}
            <Button type="submit" disabled={busy || held}>
              {busy ? "Enviando…" : "Confirmar horário"}
            </Button>
            <p className="text-xs leading-5 text-ink-soft">
              O primeiro nome segue em texto só para avisar a profissional da reserva. WhatsApp, nome completo e
              observação são cifrados neste aparelho. Sem conta e sem o seu e-mail. Leia a{" "}
              <Link href="/privacidade" className="underline">
                Política de Privacidade
              </Link>
              .
            </p>
          </form>
        </section>
      ) : null}

      {step < 3 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-background/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div aria-live="polite">
              <p className="text-sm text-ink-soft">
                {picks.length === 0 ? "Nenhum serviço" : quote.ok ? formatDuration(quote.durationMinutes) : "Escolha a opção"}
              </p>
              <p className="font-semibold">{formatBRL(quote.priceCents)}</p>
            </div>
            <div className="flex gap-2">
              {step === 2 ? (
                <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                  Voltar
                </Button>
              ) : null}
              <Button
                type="button"
                disabled={step === 1 ? !quote.ok : !slot}
                onClick={() => {
                  setError(null);
                  if (step === 1) setStep(2);
                  else if (slot) setStep(3);
                }}
              >
                Continuar
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <Button type="button" variant="ghost" onClick={() => setStep(2)}>
            Voltar ao horário
          </Button>
        </div>
      )}
    </main>
  );

  async function confirm() {
    if (!quote.ok || !slot) {
      setError("Escolha os serviços e um horário.");
      return;
    }
    if (name.trim().length < 2) {
      setError("Diga seu nome.");
      return;
    }
    if (!isClientPhone(phone)) {
      setError("Confira o WhatsApp, com DDD.");
      return;
    }
    const phoneHash = await hashBookingPhone(phone);
    if (!phoneHash) {
      setError("Confira o WhatsApp, com DDD.");
      return;
    }
    setBusy(true);
    setError(null);
    setHeld(false);
    const when = `${formatDayLabel(day)} às ${formatTime(slot)}`;
    const intakeUrl = selectionRequiresAnamnesis(studio.services, picks)
      ? intakeLink(window.location.origin, slug, intakeServiceSlug(studio.services, picks))
      : null;
    const messageFor = (manageUrl: string) =>
      buildBookingConfirmation({
        businessName: studio.businessName,
        clientName: name.trim(),
        whenLabel: when,
        lines: quote.lines.map((line) => line.label),
        totalLabel: formatBRL(quote.priceCents),
        durationLabel: formatDuration(quote.durationMinutes),
        policy: studio.cancellationPolicy,
        manageUrl,
        intakeUrl: intakeUrl ?? undefined,
      });
    try {
      if (preview) {
        const manageUrl = manageBookingUrl(window.location.origin, slug, "a".repeat(48));
        setDone({ when, manageUrl, message: messageFor(manageUrl), intakeUrl });
        return;
      }
      const supabase = createClient();
      if (!supabase) throw new Error(SUPABASE_SETUP_MESSAGE);
      const open = await publicBookingOpen(supabase, slug, phoneHash);
      if (open === false) {
        setHeld(true);
        return;
      }
      const publicKey = await importPublicKeyFromSpkiB64(studio.publicKeySpki);
      const envelope = await hybridEncrypt(publicKey, {
        name: name.trim(),
        phone: phone.trim(),
        note: note.trim(),
      });
      const created = await postPublicBooking({
        slug,
        startsAt: slot,
        items: picks.map((pick) => ({
          serviceId: pick.serviceId,
          variantId: pick.variantId,
          addonIds: pick.addonIds,
        })),
        ciphertextB64: envelope.ciphertextB64,
        ivB64: envelope.ivB64,
        wrappedKeyB64: envelope.wrappedKeyB64,
        phoneHash,
        givenName: clientGivenName(name) ?? "",
      });
      const manageUrl = manageBookingUrl(window.location.origin, slug, created.manage_token);
      setDone({ when, manageUrl, message: messageFor(manageUrl), intakeUrl });
    } catch (caught) {
      const raw =
        caught && typeof caught === "object" && "message" in caught ? String((caught as { message: unknown }).message) : "";
      if (/reserva_pelo_whatsapp/i.test(raw)) setHeld(true);
      else setError(humanizeError(caught));
    } finally {
      setBusy(false);
    }
  }
}

function initialPicks(linked: { id: string; variants: unknown[] } | null): ServicePick[] {
  if (!linked || linked.variants.length > 0) return [];
  return [{ serviceId: linked.id, variantId: null, addonIds: [] }];
}

function toggleService(current: ServicePick[], serviceId: string, hasVariants: boolean): ServicePick[] {
  const exists = current.some((item) => item.serviceId === serviceId);
  if (exists) return current.filter((item) => item.serviceId !== serviceId);
  return [...current, { serviceId, variantId: hasVariants ? null : null, addonIds: [] }];
}

function upsertPick(current: ServicePick[], pick: ServicePick): ServicePick[] {
  const exists = current.some((item) => item.serviceId === pick.serviceId);
  if (!exists) return [...current, pick];
  return current.map((item) => (item.serviceId === pick.serviceId ? pick : item));
}
