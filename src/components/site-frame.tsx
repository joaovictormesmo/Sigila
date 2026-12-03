import Link from "next/link";
import { HomeReturnLink } from "@/components/home-return";
import { Logo } from "@/components/logo";

export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-2 gap-y-2 px-4 py-3">
          <HomeReturnLink href="/" label="Início" ariaLabel="Voltar ao início" />
          <Link href="/" aria-label="Sigila, página inicial" className="shrink-0">
            <Logo className="h-7" />
          </Link>
          <nav className="ml-auto flex shrink-0 items-center gap-1 text-sm sm:gap-2">
            <Link href="/entrar" className="inline-flex min-h-11 items-center rounded-[40px] px-3 text-ink-soft hover:text-ink">
              Entrar
            </Link>
            <Link href="/cadastro" className="press inline-flex min-h-11 items-center rounded-[40px] bg-primary px-4 font-semibold text-on-primary">
              Criar conta
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">{children}</main>
      <footer className="border-t border-line/80 px-4 py-6 text-sm text-ink-soft">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-4">
          <Logo className="h-7" />
          <span>fuso de Brasília · valores em real</span>
          <Link href="/privacidade" className="underline-offset-4 hover:text-accent hover:underline">
            Privacidade
          </Link>
          <Link href="/termos" className="underline-offset-4 hover:text-accent hover:underline">
            Termos
          </Link>
          <Link href="/privacidade#cookies" className="underline-offset-4 hover:text-accent hover:underline">
            Cookies
          </Link>
          <a className="underline-offset-4 hover:text-accent hover:underline" href="mailto:suporte.sigilaapp@gmail.com">
            suporte.sigilaapp@gmail.com
          </a>
        </div>
      </footer>
    </div>
  );
}
