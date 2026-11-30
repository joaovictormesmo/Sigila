"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  IconCalendar,
  IconHome,
  IconMenu,
  IconNote,
  IconSearch,
  IconSun,
  IconWallet,
} from "@/components/landing/icons";

const RAIL = [
  { href: "#hoje", label: "Hoje", icon: IconHome, tab: true },
  { href: "#agenda", label: "Agenda", icon: IconCalendar, tab: true },
  { href: "#caixa", label: "Caixa", icon: IconWallet, tab: true },
  { href: "#notas", label: "Notas", icon: IconNote, tab: true },
] as const;

export function LandingShell({
  children,
  onSearch,
}: {
  children: React.ReactNode;
  onSearch: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [dark, setDark] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [wideHeader, setWideHeader] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("sigila-theme");
    const next = stored === "dark";
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    const query = window.matchMedia("(min-width: 721px)");
    const headerQuery = window.matchMedia("(min-width: 768px)");
    const applyHeader = () => setWideHeader(headerQuery.matches);
    applyHeader();
    headerQuery.addEventListener("change", applyHeader);
    const apply = () => setDesktop(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => {
      query.removeEventListener("change", apply);
      headerQuery.removeEventListener("change", applyHeader);
    };
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    window.localStorage.setItem("sigila-theme", next ? "dark" : "light");
  }

  const today = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date());

  return (
    <div className="lp flex h-svh flex-col overflow-hidden bg-chrome text-chrome-text">
      <header className="relative z-40 flex h-[calc(60px+env(safe-area-inset-top))] shrink-0 items-center gap-3 px-3 pt-[env(safe-area-inset-top)] md:px-4">
        <div className="flex shrink-0 items-center gap-1">
          {desktop ? (
            <button
              type="button"
              className="grid size-10 place-items-center rounded-[12px] hover:bg-chrome-hover"
              aria-expanded={open}
              aria-controls="desktop-navigation"
              aria-label={open ? "Recolher navegação" : "Expandir navegação"}
              onClick={() => setOpen((value) => !value)}
            >
              <IconMenu />
            </button>
          ) : null}
          <Link href="/" className="grid h-10 place-items-center px-1.5 text-[15px] font-semibold tracking-[-0.04em]" aria-label="Sigila">
            SIGILA
          </Link>
        </div>
        <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block">
          <p className="rounded-full bg-chrome-fill px-3 py-1 text-[12px] text-chrome-mute">{today}</p>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            className={wideHeader ? "lp-search-pill" : "grid size-9 place-items-center rounded-full hover:bg-chrome-hover"}
            aria-label="Buscar no painel"
            onClick={onSearch}
          >
            <IconSearch size={16} />
            {wideHeader ? (
              <>
                <span>buscar</span>
                <kbd>Ctrl K</kbd>
              </>
            ) : null}
          </button>
          <button
            type="button"
            className="hidden size-9 place-items-center rounded-full hover:bg-chrome-hover md:grid"
            aria-label={dark ? "Usar tema claro" : "Usar tema escuro"}
            onClick={toggleTheme}
          >
            <IconSun />
          </button>
          <Link href="/entrar" className="lp-press hidden h-9 items-center rounded-[10px] px-3.5 text-[14px] font-semibold hover:bg-chrome-fill min-[640px]:flex">
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="lp-press ml-1 inline-flex h-9 items-center rounded-[10px] bg-primary px-4 text-[14px] font-semibold text-on-primary hover:brightness-105"
          >
            Criar conta
          </Link>
        </div>
      </header>
      <div
        className="grid min-h-0 flex-1 overflow-hidden"
        style={desktop ? { gridTemplateColumns: `${open ? 232 : 76}px minmax(0, 1fr)` } : undefined}
      >
        {desktop ? (
          <nav
            id="desktop-navigation"
            aria-label="principal"
            data-open={open}
            className="lp-rail flex h-full min-h-0 flex-col items-center gap-2 px-4 pt-4 pb-4"
          >
            {RAIL.map((item) => (
              <a key={item.href} href={item.href} className="lp-rail-btn" aria-label={item.label}>
                <item.icon />
                {open ? <span>{item.label}</span> : null}
              </a>
            ))}
            <i className="my-2 h-px w-6 shrink-0 bg-chrome-hover" />
            <Link href="/entrar" className="lp-rail-btn mt-auto bg-primary text-on-primary hover:brightness-110" aria-label="Entrar">
              <span className="grid size-5 place-items-center text-[12px] font-bold">→</span>
              {open ? <span>Entrar</span> : null}
            </Link>
          </nav>
        ) : null}
        <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] md:pr-2 md:pb-2">
          <div className="h-3.5" aria-hidden="true" />
          <div className="relative min-h-0 overflow-hidden rounded-[24px] bg-background md:rounded-[28px] max-md:mx-1.5">
            <div className="h-full overflow-x-hidden overflow-y-auto overscroll-contain">
              <main className="lp-sheet-in mx-auto w-full max-w-[1280px] px-4 pt-14 pb-16 text-text-primary sm:px-8 md:pt-16">
                {children}
              </main>
            </div>
          </div>
          {desktop ? null : (
            <nav className="lp-bottom" aria-label="principal">
              {RAIL.map((item) => (
                <a key={item.href} href={item.href}>
                  <item.icon size={18} />
                  {item.label}
                </a>
              ))}
              <Link href="/entrar">
                <span className="text-[16px] leading-none">→</span>
                Entrar
              </Link>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
