"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { useToast } from "@/components/motion/toast";
import { WorkHoursEditor } from "@/components/work-hours-editor";
import { SuggestedServices } from "@/components/service-presets";
import { Banner, Button, Card, Field, PageHeader, TextInput } from "@/components/ui";
import { buildReadableExport, collectAccountData, downloadJson } from "@/lib/lgpd/export";
import { humanizeError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { DEFAULT_WORK_HOURS, isValidInterval, slugify, type WorkHours } from "@/lib/work-hours";

export function SettingsScreen() {
  const { userId, email, profile, vault, replaceProfile, signOut } = useApp();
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
  const [integrations, setIntegrations] = useState<{ whatsappCloud: boolean; asaas: boolean; mercadopago: boolean } | null>(null);

  useEffect(() => {
    void fetch("/api/integracoes")
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (body) setIntegrations(body);
      })
      .catch(() => setIntegrations(null));
  }, []);

  const origin = typeof window === "undefined" ? "" : window.location.origin;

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
          EXCLUIR para confirmar.
        </p>
        <TextInput className="mt-3 max-w-xs" value={erase} onChange={(event) => setErase(event.target.value)} />
        <Button
          className="mt-3"
          variant="danger"
          disabled={erase !== "EXCLUIR"}
          onClick={async () => {
            const supabase = createClient();
            if (!supabase) return;
            const { error: rpcError } = await supabase.rpc("delete_my_account");
            if (rpcError) {
              setError(humanizeError(rpcError));
              return;
            }
            await signOut();
          }}
        >
          Apagar conta
        </Button>
      </Card>
    </div>
  );
}
