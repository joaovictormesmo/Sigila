"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AppMockup } from "@/components/landing/app-mockup";
import { Reveal } from "@/components/motion/reveal";
import { PricingTable } from "@/components/pricing/pricing-table";
import { track } from "@/lib/analytics";
import { HOW_IT_WORKS, SOCIAL_PROOF, SUPPORT_EMAIL, landingFaq } from "@/lib/landing/content";
import { TRIAL_DAYS } from "@/lib/plans/config";

const FEATURES = [
  {
    title: "Agenda",
    text: "O horário do dia e um link para a cliente marcar, sem planilha.",
  },
  {
    title: "Fichas cifradas",
    text: "Anotações e fotos são cifradas neste aparelho. O servidor guarda só o texto ilegível.",
  },
  {
    title: "Fiado e recebimentos",
    text: "Pix, cartão, dinheiro ou o que ficou para receber, no próprio atendimento.",
  },
  {
    title: "Negócio separado do pessoal",
    text: "O que entrou no serviço não se mistura com as contas da casa nem com o pró-labore.",
  },
];

export function SalesHome() {
  const questions = landingFaq();

  useEffect(() => {
    track("visita");
  }, []);

  return (
    <div className="min-h-full bg-background text-text-primary">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href="/" className="inline-flex items-center gap-2" aria-label="sigila, página inicial">
            <Mark />
            <span className="font-serif text-xl tracking-tight lowercase">sigila</span>
          </Link>
          <nav className="flex items-center gap-4 text-base text-text-secondary" aria-label="Nesta página">
            <a className="transition-colors duration-200 hover:text-accent" href="#como-funciona">
              Como funciona
            </a>
            <a className="transition-colors duration-200 hover:text-accent" href="#precos">
              Preços
            </a>
            <a className="transition-colors duration-200 hover:text-accent" href="#perguntas">
              Perguntas
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/entrar" className="inline-flex min-h-11 items-center rounded-full px-3 text-base text-text-secondary transition-colors duration-200 hover:text-text-primary">
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-base font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
            >
              Testar {TRIAL_DAYS} dias grátis
            </Link>
          </div>
        </div>
      </header>

      <main id="conteudo">
        <section className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-16 sm:py-24 md:grid-cols-[1.1fr_0.9fr]">
          <Reveal>
            <p className="text-sm font-medium uppercase tracking-[0.16em] text-text-faint">Para quem atende por conta própria</p>
            <h1 className="mt-4 max-w-xl font-serif text-3xl leading-[1.05] tracking-tight sm:text-4xl">
              agenda, fichas e caixa. com sigilo.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-8 text-text-secondary">
              O dia, a ficha e o dinheiro do trabalho, sem misturar com as contas da casa.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/cadastro"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-base font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
              >
                Testar {TRIAL_DAYS} dias grátis
              </Link>
              <Link
                href="/demo"
                className="inline-flex min-h-11 items-center justify-center rounded-full px-3 text-base font-medium text-accent underline-offset-4 hover:underline"
              >
                Ver demonstração
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <AppMockup />
          </Reveal>
        </section>

        <section aria-label="Por que confiar" className="border-t border-border">
          <ul className="mx-auto grid max-w-5xl gap-4 px-4 py-8 sm:grid-cols-3">
            {[
              ["Sigilo no aparelho", "A ficha é cifrada antes de sair daqui."],
              ["Sem cartão", `${TRIAL_DAYS} dias de Pro para testar.`],
              ["Dados exportáveis", "Você baixa uma cópia e pode apagar a conta."],
            ].map(([title, text]) => (
              <li key={title} className="rounded-2xl border border-border bg-surface px-4 py-4">
                <p className="font-medium">{title}</p>
                <p className="mt-1 text-base leading-7 text-text-secondary">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="como-funciona" className="scroll-mt-28 border-t border-border">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:py-24">
            <Reveal>
              <h2 className="font-serif text-3xl tracking-tight">Como funciona</h2>
            </Reveal>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {HOW_IT_WORKS.map((step, index) => (
                <li key={step.title} className="rounded-3xl border border-border bg-surface p-5">
                  <StepArt index={index} />
                  <p className="mt-4 text-sm font-medium text-accent">Passo {index + 1}</p>
                  <h3 className="mt-1 font-serif text-xl">{step.title}</h3>
                  <p className="mt-2 text-base leading-7 text-text-secondary">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:py-24">
            <h2 className="font-serif text-3xl tracking-tight">O que cabe no dia</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((feature) => (
                <article key={feature.title} className="rounded-3xl border border-border bg-surface p-5">
                  <h3 className="font-serif text-xl">{feature.title}</h3>
                  <p className="mt-2 text-base leading-7 text-text-secondary">{feature.text}</p>
                </article>
              ))}
            </div>
            <p className="mt-8 text-base text-text-secondary">Estética, beleza, personal e terapeutas.</p>
          </div>
        </section>

        {SOCIAL_PROOF && (SOCIAL_PROOF.userCount > 0 || SOCIAL_PROOF.quotes.length > 0) ? (
          <section className="border-t border-border" aria-label="Quem usa">
            <div className="mx-auto max-w-5xl px-4 py-20">
              {SOCIAL_PROOF.userCount > 0 ? (
                <p className="font-serif text-3xl tracking-tight">{SOCIAL_PROOF.userCount} profissionais já usam o sigila.</p>
              ) : null}
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {SOCIAL_PROOF.quotes.map((quote) => (
                  <blockquote key={quote.name} className="rounded-3xl border border-border bg-surface p-5">
                    <p className="text-lg leading-8">“{quote.text}”</p>
                    <footer className="mt-3 text-base text-text-secondary">
                      {quote.name} · {quote.role}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section id="sigilo" className="border-t border-border">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:py-24">
            <h2 className="font-serif text-3xl tracking-tight">Sigilo, em linguagem simples</h2>
            <div className="mt-8 grid gap-4">
              <article className="rounded-3xl border border-border bg-surface p-5">
                <h3 className="font-serif text-xl">O que acontece se eu trocar de celular?</h3>
                <p className="mt-2 text-base leading-7 text-text-secondary">
                  Você entra com o mesmo e-mail. A agenda e o caixa vêm junto. A senha do cofre você digita de novo
                  neste aparelho. Ela não fica salva na conta.
                </p>
              </article>
              <article className="rounded-3xl border border-border bg-surface p-5">
                <h3 className="font-serif text-xl">E se eu esquecer a senha?</h3>
                <p className="mt-2 text-base leading-7 text-text-secondary">
                  A senha de entrar dá para redefinir por e-mail. A senha do cofre, não. Sem ela, as fichas e as fotos
                  não abrem — nem o suporte consegue. Enquanto você lembra, exporte uma cópia em Ajustes.
                </p>
                <p className="mt-3 text-base leading-7 text-warning">
                  Ainda não há chave de recuperação para imprimir ou baixar. Criar uma exigiria mudar como a senha vira
                  a chave, e isso quebraria as fichas de quem já usa. O cofre fica como está.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="precos" className="scroll-mt-28 border-t border-border">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:py-24">
            <h2 className="text-center font-serif text-3xl tracking-tight">Preços</h2>
            <p className="mx-auto mt-3 max-w-lg text-center text-lg leading-8 text-text-secondary">
              {TRIAL_DAYS} dias de Pro, sem cartão. Quando o teste acaba, a conta segue no Grátis. A cobrança do Pro
              ainda não está ligada: a lista de espera guarda o seu e-mail.
            </p>
            <div className="mt-10">
              <PricingTable />
            </div>
          </div>
        </section>

        <section id="perguntas" className="scroll-mt-28 border-t border-border">
          <div className="mx-auto max-w-2xl px-4 py-20 sm:py-24">
            <h2 className="font-serif text-3xl tracking-tight">Perguntas</h2>
            <div className="mt-8 divide-y divide-border">
              {questions.map((item) => (
                <details key={item.q} className="group py-2">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span aria-hidden="true" className="text-text-faint group-open:hidden">
                      +
                    </span>
                    <span aria-hidden="true" className="hidden text-text-faint group-open:inline">
                      –
                    </span>
                  </summary>
                  <p className="pb-3 text-base leading-7 text-text-secondary">{item.a}</p>
                </details>
              ))}
            </div>
            <div className="mt-14">
              <h2 className="font-serif text-3xl tracking-tight">Comece pelo teste.</h2>
              <Link
                href="/cadastro"
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-base font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
              >
                Testar {TRIAL_DAYS} dias grátis
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-8 text-base text-text-secondary">
          <span className="font-serif text-lg text-text-primary lowercase">sigila</span>
          <Link href="/privacidade" className="underline-offset-4 hover:text-accent hover:underline">
            Privacidade
          </Link>
          <Link href="/termos" className="underline-offset-4 hover:text-accent hover:underline">
            Termos
          </Link>
          <Link href="/privacidade#cookies" className="underline-offset-4 hover:text-accent hover:underline">
            Cookies
          </Link>
          <a className="underline-offset-4 hover:text-accent hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </div>
      </footer>
    </div>
  );
}

function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="10" width="16" height="10" rx="2" stroke="#8FAF9A" strokeWidth="1.6" />
      <path d="M8 10V8a4 4 0 0 1 8 0v2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function StepArt({ index }: { index: number }) {
  const common = { width: 72, height: 56, viewBox: "0 0 72 56", fill: "none", "aria-hidden": true } as const;
  return (
    <svg {...common}>
      <rect x="1" y="1" width="70" height="54" rx="12" stroke="currentColor" className="text-border" />
      {index === 0 ? (
        <>
          <rect x="16" y="16" width="22" height="24" rx="4" stroke="#8FAF9A" strokeWidth="1.6" />
          <path d="M22 16v-2a6 6 0 0 1 12 0v2" stroke="currentColor" strokeWidth="1.6" />
        </>
      ) : null}
      {index === 1 ? (
        <>
          <rect x="12" y="14" width="28" height="28" rx="6" stroke="#8FAF9A" strokeWidth="1.6" />
          <path d="M20 28h12M26 22v12" stroke="currentColor" strokeWidth="1.6" />
        </>
      ) : null}
      {index === 2 ? (
        <>
          <rect x="12" y="16" width="34" height="24" rx="6" stroke="#8FAF9A" strokeWidth="1.6" />
          <path d="M12 24h34" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="38" cy="31" r="2" fill="#8FAF9A" />
        </>
      ) : null}
    </svg>
  );
}
