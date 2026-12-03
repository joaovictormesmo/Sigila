"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { SigilaLock } from "@/components/brand/sigila-lock";
import { HomeReturnLink } from "@/components/home-return";
import { Logo } from "@/components/logo";
import { Banner, Button, Field, Skeleton, TextInput } from "@/components/ui";
import { VaultError } from "@/lib/crypto/vault";
import { humanizeError } from "@/lib/errors";
import { homeReturnFor } from "@/lib/home-return";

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

const MOBILE_TABS = [
  { href: "/painel", label: "Painel" },
  { href: "/agenda", label: "Agenda" },
  { href: "/clientes", label: "Fichas" },
  { href: "/recebimentos", label: "Caixa" },
];

const MOBILE_MORE = NAV.filter((item) => !MOBILE_TABS.some((tab) => tab.href === item.href));

function isActive(pathname: string, href: string) {
  if (href === "/painel") return pathname === "/painel";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function ShellHomeLink({ pathname }: { pathname: string }) {
  const target = homeReturnFor(pathname);
  if (target?.mount !== "shell") return null;
  return <HomeReturnLink href={target.href} label={target.label} ariaLabel={target.ariaLabel} />;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { ready, configError, userId, profile, vault, signOut, lock } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sealing, setSealing] = useState(false);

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
        <div className="mb-6">
          <ShellHomeLink pathname={pathname} />
        </div>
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
    return (
      <div className="mx-auto grid max-w-xl gap-3 px-4 py-16" aria-busy="true" aria-label="Abrindo sua conta">
        <ShellHomeLink pathname={pathname} />
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="mb-6">
          <ShellHomeLink pathname={pathname} />
        </div>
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

  const showShellHome = homeReturnFor(pathname)?.mount === "shell";

  return (
    <div className="md:grid md:min-h-full md:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-surface text-ink shadow-[4px_0_16px_rgba(42,34,28,0.06)] md:flex">
        <div className="px-5 py-6">
          <Logo />
          <p className="mt-3 text-base text-text-secondary">{profile.business_name || "Seu estúdio"}</p>
        </div>
        <nav className="grid gap-1 px-3" aria-label="Seções">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={`min-h-11 rounded-lg border-l-2 px-3 py-2 text-base transition-[background-color,box-shadow,color] duration-200 ${
                isActive(pathname, item.href)
                  ? "border-primary bg-background font-semibold text-ink shadow-sm"
                  : "border-transparent text-text-secondary hover:bg-fill hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mx-3 mt-auto mb-4 min-h-11 rounded-lg px-3 py-2 text-left text-base text-text-secondary hover:bg-fill hover:text-ink"
        >
          Sair
        </button>
      </aside>
      <div className="flex h-dvh flex-col overflow-hidden md:block md:h-auto md:min-h-full md:overflow-visible">
        <header className="z-20 shrink-0 border-b border-border bg-surface pt-[env(safe-area-inset-top)] shadow-sm md:hidden">
          <div className="flex items-center gap-2 px-4 py-3">
            <Logo className="h-7 shrink-0" />
            <div className="ml-auto flex items-center gap-2">
              {showShellHome ? (
                <div className="md:hidden">
                  <ShellHomeLink pathname={pathname} />
                </div>
              ) : null}
              <button type="button" className="inline-flex min-h-11 items-center px-2 text-base text-text-secondary" onClick={() => void signOut()}>
                Sair
              </button>
            </div>
          </div>
        </header>
        <div className="shrink-0">
        {vault.status !== "unlocked" ? (
          <div className={`border-b border-line bg-warn-bg px-4 py-3 text-sm text-warn md:px-8 ${showShellHome ? "md:sticky md:top-0 md:z-20" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                {showShellHome ? (
                  <div className="hidden md:block">
                    <ShellHomeLink pathname={pathname} />
                  </div>
                ) : null}
                <p>As fichas estão trancadas. A frase-senha fica só neste navegador.</p>
              </div>
              <Button variant="secondary" onClick={() => setUnlockOpen(true)}>
                Abrir cofre
              </Button>
            </div>
          </div>
        ) : (
          <div className={`flex items-center gap-3 border-b border-line px-4 py-2 md:px-8 ${showShellHome ? "sticky top-0 z-20 bg-background" : "justify-end"}`}>
            {showShellHome ? (
              <div className="hidden md:block">
                <ShellHomeLink pathname={pathname} />
              </div>
            ) : null}
            <button
              type="button"
              className={`inline-flex min-h-11 items-center px-1 text-sm text-text-secondary underline-offset-4 hover:underline ${showShellHome ? "ml-auto" : ""}`}
              onClick={() => {
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                setSealing(true);
                window.setTimeout(() => {
                  lock();
                  setSealing(false);
                }, reduce ? 0 : 900);
              }}
            >
              Trancar cofre
            </button>
          </div>
        )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-pt-6 md:overflow-visible">
        <OfflineNotice />
        <div className="px-4 py-6 pb-28 md:px-8 md:pb-6">{children}</div>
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
      </div>
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_16px_rgba(42,34,28,0.08)] backdrop-blur md:hidden"
        aria-label="Seções"
      >
        <ul className="grid grid-cols-5">
          {MOBILE_TABS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={`flex min-h-14 items-center justify-center px-1 text-sm font-medium ${
                  isActive(pathname, item.href) ? "text-accent" : "text-text-secondary"
                }`}
              >
                {item.label}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="flex min-h-14 w-full items-center justify-center text-sm font-medium text-text-secondary"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
            >
              Mais
            </button>
          </li>
        </ul>
      </nav>
      {moreOpen ? (
        <div className="fixed inset-0 z-40 bg-tinta/75 md:hidden" onClick={() => setMoreOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mais seções"
            className="absolute inset-x-0 bottom-0 max-h-[min(92dvh,calc(100dvh-env(safe-area-inset-top)))] overflow-auto rounded-t-3xl border border-border bg-surface p-4 pt-5 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="grid gap-1">
              {MOBILE_MORE.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-3 text-base"
                >
                  {item.label}
                </Link>
              ))}
              <button
                type="button"
                className="flex min-h-11 items-center rounded-xl px-3 text-left text-base text-text-secondary"
                onClick={() => void signOut()}
              >
                Sair
              </button>
              <button type="button" className="min-h-11 rounded-xl px-3 text-left text-base" onClick={() => setMoreOpen(false)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {sealing ? <SealOverlay /> : null}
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

function SealOverlay() {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setOpen(false), 40);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-tinta/80">
      <SigilaLock open={open} size={96} label="Cofre fechando" />
    </div>
  );
}

function UnlockDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { unlock } = useApp();
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-tinta/75 px-0 pt-[env(safe-area-inset-top)] sm:place-items-center sm:p-4"
      onClick={onClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="unlock-title"
        className="max-h-[min(92dvh,calc(100dvh-env(safe-area-inset-top)))] w-full max-w-md overflow-auto rounded-t-3xl border border-border bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lg sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          try {
            await unlock(passphrase);
            setPassphrase("");
            setOpened(true);
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.setTimeout(() => {
              setOpened(false);
              onClose();
            }, reduce ? 0 : 700);
          } catch (caught) {
            setError(caught instanceof VaultError ? caught.message : humanizeError(caught));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="flex items-center gap-3">
          <SigilaLock open={opened} size={56} label={opened ? "Cofre aberto" : "Cofre fechado"} />
          <h2 id="unlock-title" className="font-sans text-2xl font-bold leading-snug tracking-tight">
            Abrir cofre
          </h2>
        </div>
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
              autoFocus
              aria-invalid={error ? true : undefined}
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
