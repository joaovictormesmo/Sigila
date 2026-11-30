"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteFrame } from "@/components/site-frame";
import { Banner, Button, Field, TextInput } from "@/components/ui";
import { signInWithGoogle } from "@/lib/auth/google";
import { TERMS_VERSION } from "@/lib/constants";
import { track } from "@/lib/analytics";
import { humanizeError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";

export function EntrarForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <SiteFrame>
      <form
        className="mx-auto grid max-w-md gap-4 py-8"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          const supabase = createClient();
          if (!supabase) {
            setError(SUPABASE_SETUP_MESSAGE);
            setBusy(false);
            return;
          }
          const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
          if (authError) {
            setError(humanizeError(authError));
            setBusy(false);
            return;
          }
          router.push("/painel");
        }}
      >
        <h1 className="font-sans text-4xl font-bold tracking-tight">Entrar</h1>
        <p className="text-sm leading-6 text-ink-soft">
          Use o e-mail e a senha da conta. A frase do cofre é outra, e só é pedida depois.
        </p>
        <Field label="E-mail">
          <TextInput
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error ? true : undefined}
          />
        </Field>
        <Field label="Senha">
          <TextInput
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={error ? true : undefined}
          />
        </Field>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <Button type="submit" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            void signInWithGoogle(false).catch((caught) => setError(humanizeError(caught)));
          }}
        >
          Entrar com Google
        </Button>
        <p className="text-sm leading-6 text-ink-soft">
          A primeira vez com o Google também cria a conta. Leia a{" "}
          <Link href="/privacidade" className="text-accent underline">
            Política
          </Link>{" "}
          e os{" "}
          <Link href="/termos" className="text-accent underline">
            Termos
          </Link>{" "}
          antes.
        </p>
        <p className="text-base text-ink-soft">
          Ainda não tem conta?{" "}
          <Link href="/cadastro" className="inline-flex min-h-11 items-center font-semibold text-accent underline">
            Criar conta
          </Link>
        </p>
      </form>
    </SiteFrame>
  );
}

export function CadastroForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <SiteFrame>
      <form
        className="mx-auto grid max-w-md gap-4 py-8"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!consent) {
            setError("É preciso aceitar a política e os termos para criar a conta.");
            return;
          }
          setBusy(true);
          setError(null);
          const supabase = createClient();
          if (!supabase) {
            setError(SUPABASE_SETUP_MESSAGE);
            setBusy(false);
            return;
          }
          const { data, error: authError } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: name,
                lgpd_consent: "true",
                terms_version: TERMS_VERSION,
              },
              emailRedirectTo: `${window.location.origin}/painel`,
            },
          });
          if (authError) {
            setError(humanizeError(authError));
            setBusy(false);
            return;
          }
          if (!data.session) {
            track("cadastro");
            setNotice("Enviamos um e-mail de confirmação. Abra o link e depois entre.");
            setBusy(false);
            return;
          }
          track("cadastro");
          router.push("/comecar");
        }}
      >
        <p className="text-sm font-medium text-text-faint">Passo 1 de 2 · conta</p>
        <h1 className="font-sans text-4xl font-bold tracking-tight">Criar conta</h1>
        <ol className="grid grid-cols-2 gap-2 text-sm" aria-label="Passos">
          <li className="rounded-xl border border-accent bg-surface px-3 py-2 font-semibold">1 · Conta</li>
          <li className="rounded-xl border border-border px-3 py-2 text-text-secondary">2 · Cofre</li>
        </ol>
        <p className="text-sm leading-6 text-ink-soft">
          A senha de login só abre a conta. A frase que protege as fichas vem no próximo passo, e
          essa não dá para redefinir por e-mail.
        </p>
        <Field label="Seu nome">
          <TextInput required value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="E-mail">
          <TextInput
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Senha" hint="Pelo menos 8 caracteres. Esta é a senha de login.">
          <TextInput
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <label className="flex items-start gap-2 text-sm leading-6">
          <input
            type="checkbox"
            className="mt-1"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            required
          />
          <span>
            Li e aceito a{" "}
            <Link href="/privacidade" className="underline" target="_blank">
              Política de Privacidade
            </Link>{" "}
            e os{" "}
            <Link href="/termos" className="underline" target="_blank">
              Termos de Uso
            </Link>
            . Autorizo o tratamento dos meus dados de conta para criar e manter o meu acesso ao
            Sigila.
          </span>
        </label>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        {notice ? <Banner>{notice}</Banner> : null}
        <Button type="submit" disabled={busy}>
          {busy ? "Criando…" : "Criar conta"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={!consent || busy}
          onClick={() => {
            if (!consent) {
              setError("É preciso aceitar a política e os termos para criar a conta.");
              return;
            }
            void signInWithGoogle(true).catch((caught) => setError(humanizeError(caught)));
          }}
        >
          Criar conta com Google
        </Button>
      </form>
    </SiteFrame>
  );
}
