"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Logo } from "@/components/logo";
import { Banner, Button, Field, TextInput } from "@/components/ui";
import { VaultError } from "@/lib/crypto/vault";
import { humanizeError } from "@/lib/errors";

const NAV = [
  { href: "/painel", label: "Painel" },
  { href: "/agenda", label: "Agenda" },
  { href: "/clientes", label: "Clientes" },
  { href: "/servicos", label: "Serviços" },
  { href: "/recebimentos", label: "Recebimentos" },
  { href: "/financeiro", label: "Financeiro" },
  { href: "/pessoal", label: "Pessoal" },
  { href: "/ajustes", label: "Ajustes" },
  { href: "/planos", label: "Planos" },
];

function isActive(pathname: string, href: string) {
  if (href === "/painel") return pathname === "/painel";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { ready, configError, userId, profile, vault, signOut, lock } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [unlockOpen, setUnlockOpen] = useState(false);

  useEffect(() => {
    if (!ready || configError) return;
    if (!userId) {
      router.replace("/entrar");
      return;
    }
    if (profile && !profile.onboarding_completed && pathname !== "/comecar") {
      router.replace("/comecar");
    }
    if (profile?.onboarding_completed && pathname === "/comecar") {
      router.replace("/painel");
    }
  }, [ready, configError, userId, profile, pathname, router]);

  if (configError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Banner tone="warn">{configError}</Banner>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-ink-soft">
          <li>Crie um projeto no Supabase.</li>
          <li>Rode o SQL de supabase/migrations no SQL Editor.</li>
          <li>Copie .env.example para .env.local e preencha a URL e a chave anon.</li>
          <li>Reinicie o npm run dev.</li>
        </ol>
      </div>
    );
  }

  if (!ready || !userId) {
    return <p className="px-4 py-16 text-sm text-ink-soft">Abrindo sua conta…</p>;
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Banner tone="danger">
          A conta existe, mas a linha em profiles não. Confira se a migração rodou por inteiro: o
          gatilho handle_new_user cria o perfil no cadastro.
        </Banner>
      </div>
    );
  }

  if (!profile.onboarding_completed) {
    return <div className="mx-auto min-h-full max-w-xl px-4 py-10">{children}</div>;
  }

  return (
    <div className="min-h-full md:grid md:grid-cols-[240px_1fr]">
      <aside className="hidden flex-col bg-chrome text-chrome-text md:flex">
        <div className="px-5 py-6">
          <Logo light />
          <p className="mt-3 text-base text-chrome-mute">{profile.business_name || "Seu estúdio"}</p>
        </div>
        <nav className="grid gap-1 px-3">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`min-h-11 rounded-xl px-3 py-2 text-base ${
                isActive(pathname, item.href) ? "bg-primary text-on-primary" : "text-chrome-mute hover:bg-chrome-hover hover:text-chrome-text"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mx-3 mt-auto mb-4 min-h-11 rounded-xl px-3 py-2 text-left text-base text-chrome-mute hover:bg-chrome-hover"
        >
          Sair
        </button>
      </aside>
      <div>
        <div className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Logo />
            <button type="button" className="text-sm text-ink-soft" onClick={() => void signOut()}>
              Sair
            </button>
          </div>
          <nav className="flex gap-2 overflow-x-auto px-3 pb-3">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-base ${
                  isActive(pathname, item.href) ? "bg-primary text-on-primary" : "bg-surface text-text-primary"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        {vault.status !== "unlocked" ? (
          <div className="border-b border-line bg-warn-bg px-4 py-3 text-sm text-warn md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>As fichas estão trancadas. A frase-senha fica só neste navegador.</p>
              <Button variant="secondary" onClick={() => setUnlockOpen(true)}>
                Abrir cofre
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end border-b border-line px-4 py-2 md:px-8">
            <button type="button" className="text-xs text-ink-soft underline" onClick={lock}>
              Trancar cofre
            </button>
          </div>
        )}
        <OfflineNotice />
        <div className="px-4 py-6 md:px-8">{children}</div>
        <footer className="mt-8 border-t border-line px-4 py-4 text-xs text-ink-soft md:px-8">
          <div className="flex flex-wrap gap-4">
            <Link href="/privacidade" className="underline-offset-4 hover:text-accent hover:underline">
              Privacidade
            </Link>
            <Link href="/termos" className="underline-offset-4 hover:text-accent hover:underline">
              Termos
            </Link>
            <Link href="/privacidade#cookies" className="underline-offset-4 hover:text-accent hover:underline">
              Cookies
            </Link>
          </div>
        </footer>
      </div>
      <UnlockDialog open={unlockOpen} onClose={() => setUnlockOpen(false)} />
    </div>
  );
}

function OfflineNotice() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  if (!offline) return null;
  return (
    <div className="px-4 pt-4 md:px-8">
      <Banner tone="warn">Sem internet. Dá para olhar o que já abriu. Gravar espera a conexão voltar.</Banner>
    </div>
  );
}

function UnlockDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { unlock } = useApp();
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/45 p-4">
      <form
        className="w-full max-w-md rounded-3xl bg-card p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await unlock(passphrase);
            setPassphrase("");
            onClose();
          } catch (caught) {
            setError(caught instanceof VaultError ? caught.message : humanizeError(caught));
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2 className="font-serif text-2xl">Abrir cofre</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Esta frase não vai para o servidor. Se estiver errada, as fichas continuam ilegíveis.
        </p>
        <div className="mt-4">
          <Field label="Frase-senha">
            <TextInput
              type="password"
              autoComplete="current-password"
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              required
            />
          </Field>
        </div>
        {error ? (
          <div className="mt-3">
            <Banner tone="danger">{error}</Banner>
          </div>
        ) : null}
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Agora não
          </Button>
            <Button type="submit" disabled={busy} aria-busy={busy}>
            {busy ? "Conferindo a frase neste aparelho…" : "Abrir"}
          </Button>
        </div>
      </form>
    </div>
  );
}
