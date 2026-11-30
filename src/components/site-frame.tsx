import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5">
        <Link href="/" aria-label="Sigila, página inicial">
          <Logo />
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/entrar" className="inline-flex min-h-11 items-center rounded-[40px] px-3 text-ink-soft hover:text-ink">
            Entrar
          </Link>
          <Link href="/cadastro" className="press inline-flex min-h-11 items-center rounded-[40px] bg-primary px-4 font-semibold text-on-primary">
            Criar conta
          </Link>
        </nav>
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
