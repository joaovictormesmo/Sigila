"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { useToast } from "@/components/motion/toast";
import { WorkHoursEditor } from "@/components/work-hours-editor";
import { SuggestedServices } from "@/components/service-presets";
import { Banner, Button, Card, Field, PageHeader, Select, TextArea, TextInput } from "@/components/ui";
import { ACCOUNT_DELETED_HREF, isDeletionConfirmed } from "@/lib/account/confirmation";
import { buildReadableExport, collectAccountData, downloadJson } from "@/lib/lgpd/export";
import { humanizeError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import {
  CHANGE_DEADLINE_CHOICES,
  DEFAULT_CANCELLATION_POLICY,
  DEFAULT_CHANGE_DEADLINE_HOURS,
  DEFAULT_CLIENT_NOTES,
  DEFAULT_HORIZON_DAYS,
  DEFAULT_NOTICE_MINUTES,
  HORIZON_CHOICES,
  NOTICE_CHOICES,
} from "@/lib/booking/policy";
import { isNotificationEmail } from "@/lib/email/address";
import { DEFAULT_WORK_HOURS, isValidInterval, slugify, type WorkHours } from "@/lib/work-hours";

export function SettingsScreen() {
  const { userId, email, profile, vault, replaceProfile } = useApp();
  const toast = useToast();
  const [businessName, setBusinessName] = useState(profile?.business_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [slug, setSlug] = useState(profile?.slug ?? "");
  const [booking, setBooking] = useState(profile?.booking_enabled ?? true);
  const [hours, setHours] = useState<WorkHours>(profile?.work_hours ?? DEFAULT_WORK_HOURS);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [erase, setErase] = useState("");
  const [erasing, setErasing] = useState(false);
  const [eraseError, setEraseError] = useState<string | null>(null);
  const [minNotice, setMinNotice] = useState(String(profile?.booking_min_notice_minutes ?? DEFAULT_NOTICE_MINUTES));
  const [horizon, setHorizon] = useState(String(profile?.booking_horizon_days ?? DEFAULT_HORIZON_DAYS));
  const [changeHours, setChangeHours] = useState(
    String(profile?.booking_change_deadline_hours ?? DEFAULT_CHANGE_DEADLINE_HOURS),
  );
  const [policyText, setPolicyText] = useState(profile?.cancellation_policy ?? DEFAULT_CANCELLATION_POLICY);
  const [important, setImportant] = useState(profile?.booking_important_notes ?? DEFAULT_CLIENT_NOTES);
  const [notifyEmail, setNotifyEmail] = useState(profile?.notify_booking_email ?? true);
  const [noticeEmail, setNoticeEmail] = useState(profile?.notification_email ?? "");
  const [integrations, setIntegrations] = useState<{
    whatsappCloud: boolean;
    asaas: boolean;
    mercadopago: boolean;
    resend: boolean;
  } | null>(null);

  useEffect(() => {
    void fetch("/api/integracoes")
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (body) setIntegrations(body);
      })
      .catch(() => setIntegrations(null));
  }, []);

  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const eraseConfirmed = isDeletionConfirmed(erase);

  async function eraseAccount() {
    if (!eraseConfirmed || erasing) return;
    setErasing(true);
    setEraseError(null);
    try {
      const response = await fetch("/api/conta/excluir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: erase }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string; ok?: boolean } | null;
      if (!response.ok || !payload?.ok) {
        setEraseError(payload?.error || "Não foi possível apagar a conta.");
        setErasing(false);
        return;
      }
      const supabase = createClient();
      try {
        await supabase?.auth.signOut({ scope: "local" });
      } catch {
        // O login já foi removido no servidor. A home abre mesmo assim.
      }
      window.location.assign(ACCOUNT_DELETED_HREF);
    } catch (caught) {
      setEraseError(humanizeError(caught));
      setErasing(false);
    }
  }

  return (
    <div className="grid max-w-3xl gap-4">
      <PageHeader title="Ajustes" lede="Link público, expediente, cópia dos seus dados e exclusão da conta." />
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {notice ? <Banner>{notice}</Banner> : null}
      <Card>
        <h2 className="font-sans font-bold tracking-tight text-2xl">Estúdio</h2>
        <form
          className="mt-4 grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!userId || !profile) return;
            const nextSlug = slugify(slug);
            if (nextSlug.length < 3) {
              setError("O link precisa ter pelo menos 3 caracteres.");
              return;
            }
            if (Object.values(hours).some((intervals) => intervals.some((interval) => !isValidInterval(interval)))) {
              setError("Confira o expediente.");
              return;
            }
            setBusy(true);
            setError(null);
            try {
              const supabase = createClient();
              if (!supabase) return;
              const payload = {
                business_name: businessName.trim(),
                phone: phone.trim() || null,
                slug: nextSlug,
                booking_enabled: booking,
                work_hours: hours,
              };
              const { error: updateError } = await supabase.from("profiles").update(payload).eq("id", userId);
              if (updateError) throw updateError;
              replaceProfile({ ...profile, ...payload } as Profile);
              setNotice("Estúdio atualizado.");
              toast("Estúdio atualizado.");
            } catch (caught) {
              setError(humanizeError(caught));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Nome">
            <TextInput value={businessName} onChange={(event) => setBusinessName(event.target.value)} required />
          </Field>
          <Field label="Telefone">
            <TextInput value={phone} onChange={(event) => setPhone(event.target.value)} />
          </Field>
          <Field
            label="Link"
            hint={
              slug
                ? `Agenda: ${origin}/b/${slugify(slug)} · Ficha: ${origin}/c/${slugify(slug)}`
                : undefined
            }
          >
            <TextInput value={slug} onChange={(event) => setSlug(slugify(event.target.value))} />
          </Field>
          {slug ? (
            <div className="flex flex-wrap gap-2">
              <a className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline" href={`/b/${slugify(slug)}`}>
                Abrir o link da cliente
              </a>
              <a className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline" href={`/c/${slugify(slug)}`}>
                Abrir o autocadastro
              </a>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const url = `${origin}/b/${slugify(slug)}`;
                  void navigator.clipboard.writeText(url).then(
                    () => toast("Link copiado."),
                    () => setError("Não foi possível copiar o link."),
                  );
                }}
              >
                Copiar link
              </Button>
            </div>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={booking} onChange={(event) => setBooking(event.target.checked)} />
            Aceitar agendamentos pelo link
          </label>
          <WorkHoursEditor value={hours} onChange={setHours} />
          <Button type="submit" disabled={busy}>
            Salvar estúdio
          </Button>
        </form>
      </Card>
      <Card>
        <h2 className="font-sans text-2xl font-bold tracking-tight">Reserva online</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          A antecedência e o prazo valem para o link da cliente. O respiro de cada serviço fica em Serviços.
        </p>
        <form
          className="mt-4 grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!userId || !profile) return;
            if (policyText.trim().length > 2000 || important.trim().length > 1500) {
              setError("Encurte a política ou o texto de importante saber.");
              return;
            }
            setBusy(true);
            setError(null);
            try {
              const supabase = createClient();
              if (!supabase) return;
              const payload = {
                booking_min_notice_minutes: Number(minNotice),
                booking_horizon_days: Number(horizon),
                booking_change_deadline_hours: Number(changeHours),
                cancellation_policy: policyText.trim(),
                booking_important_notes: important.trim(),
              };
              const { error: updateError } = await supabase.from("profiles").update(payload).eq("id", userId);
              if (updateError) throw updateError;
              replaceProfile({ ...profile, ...payload });
              setNotice("Reserva online atualizada.");
              toast("Reserva online atualizada.");
            } catch (caught) {
              setError(humanizeError(caught));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Antecedência mínima" hint="A cliente só vê horários depois desse intervalo.">
            <Select value={minNotice} onChange={(event) => setMinNotice(event.target.value)}>
              {NOTICE_CHOICES.map((choice) => (
                <option key={choice.minutes} value={choice.minutes}>
                  {choice.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Até quantos dias no futuro" hint="O calendário público não passa desse limite.">
            <Select value={horizon} onChange={(event) => setHorizon(event.target.value)}>
              {HORIZON_CHOICES.map((days) => (
                <option key={days} value={days}>
                  {days} dias
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Prazo para remarcar ou cancelar"
            hint="Depois disso, o link pede para a cliente falar no WhatsApp."
          >
            <Select value={changeHours} onChange={(event) => setChangeHours(event.target.value)}>
              {CHANGE_DEADLINE_CHOICES.map((hours) => (
                <option key={hours} value={hours}>
                  Até {hours} horas antes
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Política de cancelamento">
            <TextArea value={policyText} maxLength={2000} onChange={(event) => setPolicyText(event.target.value)} />
          </Field>
          <Button type="button" variant="secondary" onClick={() => setPolicyText(DEFAULT_CANCELLATION_POLICY)}>
            Usar o modelo
          </Button>
          <Field label="Importante saber" hint="Ex.: chegue 10 min antes, evite ácidos 48h antes.">
            <TextArea value={important} maxLength={1500} onChange={(event) => setImportant(event.target.value)} />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? "Salvando…" : "Salvar reserva online"}
          </Button>
        </form>
      </Card>
      <Card>
        <h2 className="font-sans text-2xl font-bold tracking-tight">Avisos</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          O aviso leva o primeiro nome, o serviço e o horário. Telefone e o restante do contato continuam cifrados.
          Cancelamento e remarcação pelo link usam o mesmo aviso.
        </p>
        <form
          className="mt-4 grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!userId || !profile) return;
            const nextEmail = noticeEmail.trim();
            if (nextEmail && !isNotificationEmail(nextEmail)) {
              setError("Confira o e-mail dos avisos.");
              return;
            }
            setBusy(true);
            setError(null);
            try {
              const supabase = createClient();
              if (!supabase) return;
              const payload = {
                notify_booking_email: notifyEmail,
                notification_email: nextEmail || null,
              };
              const { error: updateError } = await supabase.from("profiles").update(payload).eq("id", userId);
              if (updateError) throw updateError;
              replaceProfile({ ...profile, ...payload });
              setNotice("Avisos atualizados.");
              toast("Avisos atualizados.");
            } catch (caught) {
              setError(humanizeError(caught));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={notifyEmail} onChange={(event) => setNotifyEmail(event.target.checked)} />
            Avisar por e-mail quando alguém agendar
          </label>
          <Field
            label="E-mail dos avisos"
            hint={email ? `Em branco, usamos o e-mail da conta (${email}).` : "Em branco, usamos o e-mail da conta."}
          >
            <TextInput
              type="email"
              autoComplete="email"
              value={noticeEmail}
              maxLength={320}
              onChange={(event) => setNoticeEmail(event.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? "Salvando…" : "Salvar avisos"}
          </Button>
        </form>
      </Card>
      <Card>
        <SuggestedServices />
      </Card>
      <Card>
        <h2 className="font-sans font-bold tracking-tight text-2xl">Cofre</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Conta: {email}. A frase-senha {vault.status === "unlocked" ? "está aberta nesta aba" : "está trancada"}.
          Atualizar a página pede a frase de novo. Não existe recuperação.
        </p>
      </Card>
      <Card>
        <h2 className="font-sans font-bold tracking-tight text-2xl">Integrações</h2>
        <ul className="mt-3 grid gap-2 text-sm">
          <li>WhatsApp Cloud API: {integrations?.whatsappCloud ? "token presente" : "desligada, o app gera link wa.me"}</li>
          <li>Asaas: {integrations?.asaas ? "chave presente, sem chamada de API" : "não configurado"}</li>
          <li>Mercado Pago: {integrations?.mercadopago ? "token presente, sem chamada de API" : "não configurado"}</li>
          <li>Resend: {integrations?.resend ? "chave presente" : "não configurado, a reserva segue sem e-mail"}</li>
        </ul>
      </Card>
      <Card>
        <h2 className="font-sans font-bold tracking-tight text-2xl">Meus dados</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          A cópia cifrada é o que está no banco. A cópia legível abre as fichas aqui e grava o texto
          no arquivo — guarde esse arquivo como documento clínico. Os prazos, as bases legais e o
          pedido por e-mail estão na{" "}
          <Link href="/privacidade" className="underline">
            Política de Privacidade
          </Link>{" "}
          e nos{" "}
          <Link href="/termos" className="underline">
            Termos de Uso
          </Link>
          .
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={async () => {
              if (!userId) return;
              const supabase = createClient();
              if (!supabase) return;
              try {
                const data = await collectAccountData(supabase, userId);
                downloadJson("sigila-dados-cifrados.json", {
                  exported_at: new Date().toISOString(),
                  mode: "cifrado",
                  warning: "Ciphertext. Sem a frase-senha isto não se lê.",
                  data,
                });
              } catch (caught) {
                setError(humanizeError(caught));
              }
            }}
          >
            Baixar cópia cifrada
          </Button>
          <Button
            disabled={vault.status !== "unlocked"}
            onClick={async () => {
              if (!userId || vault.status !== "unlocked") return;
              const supabase = createClient();
              if (!supabase) return;
              try {
                const data = await collectAccountData(supabase, userId);
                const readable = await buildReadableExport(data, vault);
                downloadJson("sigila-dados-legiveis.json", {
                  exported_at: new Date().toISOString(),
                  mode: "legivel",
                  warning: "Este arquivo contém dados pessoais em texto puro.",
                  ...readable,
                  services: data.services,
                  payments: data.payments,
                  pro_labore: data.pro_labore,
                  personal_expenses: data.personal_expenses,
                  personal_goals: data.personal_goals,
                });
              } catch (caught) {
                setError(humanizeError(caught));
              }
            }}
          >
            Baixar cópia legível
          </Button>
        </div>
      </Card>
      <Card>
        <h2 className="font-sans font-bold tracking-tight text-2xl text-danger">Apagar minha conta</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Apaga o login, a agenda, o financeiro e as fotos. As fichas cifradas somem junto. Digite
          EXCLUIR para confirmar. Maiúsculas, acentos e espaços nas pontas não importam.
        </p>
        {eraseError ? (
          <div className="mt-3" role="alert">
            <Banner tone="danger">{eraseError}</Banner>
          </div>
        ) : null}
        <form
          className="mt-3 grid max-w-xs gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void eraseAccount();
          }}
        >
          <TextInput
            value={erase}
            onChange={(event) => {
              setErase(event.target.value);
              setEraseError(null);
            }}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={erasing}
            aria-label="Digite EXCLUIR para confirmar"
            aria-invalid={eraseError ? true : undefined}
          />
          {erase.trim() && !eraseConfirmed ? (
            <p className="text-sm leading-6 text-ink-soft">A palavra precisa ser EXCLUIR.</p>
          ) : null}
          <Button
            type="submit"
            variant="danger"
            disabled={!eraseConfirmed || erasing}
            aria-busy={erasing}
          >
            {erasing ? "Apagando…" : "Apagar conta"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
