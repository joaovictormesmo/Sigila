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
          <Link href="/entrar" className="rounded-full px-3 py-2 text-ink-soft hover:text-ink">
            Entrar
          </Link>
          <Link href="/cadastro" className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 font-medium text-on-primary">
            Criar conta
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">{children}</main>
      <footer className="border-t border-line/80 px-4 py-6 text-sm text-ink-soft">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-4">
          <span className="lowercase">sigila · fuso de Brasília · valores em real</span>
          <Link href="/privacidade" className="underline-offset-4 hover:text-accent hover:underline">
            Privacidade
          </Link>
          <Link href="/termos" className="underline-offset-4 hover:text-accent hover:underline">
            Termos
          </Link>
          <a className="underline-offset-4 hover:text-accent hover:underline" href="mailto:suporte.sigilaapp@gmail.com">
            suporte.sigilaapp@gmail.com
          </a>
        </div>
      </footer>
    </div>
  );
}

export function DraftBanner() {
  return (
    <p className="mb-6 rounded-2xl border border-warn/30 bg-warn-bg px-4 py-3 text-sm leading-6 text-warn">
      RASCUNHO — este texto não foi revisado por advogado. Troque antes de colocar o Sigila no ar
      para clientes de verdade. Procure os trechos marcados com [PREENCHER].
    </p>
  );
}
