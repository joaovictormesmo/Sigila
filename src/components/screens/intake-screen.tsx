"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnamnesisFields } from "@/components/anamnesis-fields";
import { Logo } from "@/components/logo";
import { SignatureCapture } from "@/components/signature-pad";
import { Banner, Button, Field, Skeleton, TextArea, TextInput } from "@/components/ui";
import { emptyAnamnesis, type Anamnesis } from "@/lib/anamnesis";
import type { SignatureDraft } from "@/lib/signature";
import { professionLabel } from "@/lib/constants";
import { fetchPublicIntakeStudio, submitPublicIntake } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { sanitizeIntake } from "@/lib/intake/payload";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";

type Studio = {
  business_name: string;
  profession: string | null;
};

export function IntakeScreen({ slug }: { slug: string }) {
  const [studio, setStudio] = useState<Studio | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [anamnesis, setAnamnesis] = useState<Anamnesis>(emptyAnamnesis());
  const [lgpd, setLgpd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [serviceSlug, setServiceSlug] = useState("");
  const [signerName, setSignerName] = useState("");
  const [signerTouched, setSignerTouched] = useState(false);
  const [signature, setSignature] = useState<SignatureDraft | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setError(SUPABASE_SETUP_MESSAGE);
      return;
    }
    let cancelled = false;
    void fetchPublicIntakeStudio(supabase, slug)
      .then((data) => {
        if (cancelled) return;
        if (!data) {
          setMissing(true);
          return;
        }
        const parsed = data as Studio;
        setStudio(parsed);
        document.title = `Sua ficha · ${parsed.business_name}`;
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("servico") ?? "";
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) setServiceSlug(value);
  }, []);

  useEffect(() => {
    if (!signerTouched) setSignerName(name);
  }, [name, signerTouched]);

  if (error && !studio) {
    return (
      <main className="mx-auto max-w-lg px-4 py-10">
        <Logo />
        <h1 className="mt-6 font-sans text-3xl font-bold leading-snug tracking-tight">Não foi possível abrir o link</h1>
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
        <h1 className="mt-6 font-sans text-4xl font-bold leading-snug tracking-tight">Link indisponível</h1>
        <p className="mt-2 text-sm text-ink-soft">Este estúdio não está recebendo fichas por este endereço.</p>
      </main>
    );
  }

  if (!studio) {
    return (
      <main className="mx-auto grid max-w-lg gap-3 px-4 py-16" aria-busy="true">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-16" />
        <Skeleton className="h-40" />
      </main>
    );
  }

  if (done) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <Logo />
        <h1 className="mt-6 font-sans text-4xl font-bold leading-snug tracking-tight">Ficha enviada</h1>
        <p className="mt-3 text-base leading-7 text-ink-soft">
          Pronto, {name.trim() || "tudo certo"}. {studio.business_name} guarda isso no cofre e apaga esta cópia em
          texto. Pode fechar.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-4 pt-8 pb-16">
      <Logo />
      <p className="mt-6 text-sm text-ink-soft">{professionLabel(studio.profession)}</p>
      <h1 className="mt-1 font-sans text-4xl font-bold leading-snug tracking-tight">{studio.business_name}</h1>
      <p className="mt-3 text-base leading-7 text-ink-soft">
        Preencha antes de chegar. Não pedimos e-mail. Leva um minuto.
      </p>
      {serviceSlug ? (
        <p className="mt-3 text-sm font-medium">Ficha para {serviceSlug.replace(/-/g, " ")}.</p>
      ) : null}
      <form
        className="mt-6 grid gap-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const parsed = sanitizeIntake({
            name: signerName || name,
            phone,
            notes,
            anamnesis,
            lgpd,
            serviceSlug,
            signature: signature
              ? { ...signature, signerName, signedAt: new Date().toISOString() }
              : null,
          });
          if (!parsed.ok) {
            setError(parsed.error);
            return;
          }
          setBusy(true);
          setError(null);
          try {
            const supabase = createClient();
            if (!supabase) throw new Error(SUPABASE_SETUP_MESSAGE);
            await submitPublicIntake(supabase, slug, parsed.value);
            setDone(true);
          } catch (caught) {
            setError(humanizeError(caught));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="rounded-2xl border border-border bg-surface p-4 text-sm leading-6">
          <p className="font-medium">Antes de enviar</p>
          <p className="mt-2 text-ink-soft">
            Nome, WhatsApp e anamnese ficam com {studio.business_name} para o seu atendimento. Até a profissional
            guardar no cofre, este cadastro fica em texto, visível só para ela. Depois a cópia é cifrada no aparelho
            dela e apagada daqui. O Sigila não lê a ficha cifrada.{" "}
            <Link href="/privacidade" className="font-semibold text-accent underline">
              Política de privacidade
            </Link>
            .
          </p>
        </div>
        <Field label="Nome">
          <TextInput
            required
            autoComplete="name"
            value={name}
            maxLength={80}
            onChange={(event) => {
              setName(event.target.value);
              if (!signerTouched) setSignerName(event.target.value);
            }}
          />
        </Field>
        <Field label="WhatsApp" hint="Com DDD. Só o estúdio usa este número.">
          <TextInput
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 90000-0000"
            value={phone}
            maxLength={40}
            onChange={(event) => setPhone(event.target.value)}
          />
        </Field>
        <AnamnesisFields
          value={anamnesis}
          onChange={setAnamnesis}
          hideConsent
          consentLabel="Estou ciente e autorizo o registro destas informações para o meu atendimento."
        />
        <SignatureCapture
          signerName={signerName}
          onSignerName={(value) => {
            setSignerTouched(true);
            setSignerName(value);
            setName(value);
          }}
          consent={anamnesis.consentimento}
          onConsent={(value) => setAnamnesis({ ...anamnesis, consentimento: value })}
          consentLabel="Estou ciente e autorizo o registro destas informações para o meu atendimento."
          onDraft={setSignature}
        />
        <Field label="Observações adicionais">
          <TextArea value={notes} maxLength={2000} onChange={(event) => setNotes(event.target.value)} />
        </Field>
        <label className="flex min-h-11 items-start gap-3 text-sm leading-6">
          <input type="checkbox" className="mt-1" checked={lgpd} onChange={(event) => setLgpd(event.target.checked)} />
          <span>Li o aviso e aceito enviar estes dados para o estúdio.</span>
        </label>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <Button type="submit" disabled={busy}>
          {busy ? "Enviando…" : "Enviar ficha"}
        </Button>
      </form>
    </main>
  );
}
