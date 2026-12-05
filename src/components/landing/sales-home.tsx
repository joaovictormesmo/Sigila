"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Suspense, useEffect, useState } from "react";
import { SigilaLock } from "@/components/brand/sigila-lock";
import { AccountDeletedNotice } from "@/components/landing/account-deleted-notice";
import { AppMockup } from "@/components/landing/app-mockup";
import { Logo } from "@/components/logo";
import { easeOut } from "@/components/motion/ease";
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

const list = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: easeOut } },
};
const titleItem = {
  hidden: { opacity: 1, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: easeOut } },
};

export function SalesHome() {
  const questions = landingFaq();
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [lockOpen, setLockOpen] = useState(true);

  useEffect(() => {
    track("visita");
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (reduce) {
      setLockOpen(false);
      return;
    }
    const timer = window.setTimeout(() => setLockOpen(false), 900);
    return () => window.clearTimeout(timer);
  }, [reduce]);

  return (
    <div className="min-h-full bg-background text-text-primary">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-[40px] focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary"
      >
        Pular para o conteúdo
      </a>
      <header
        className={`sticky top-0 z-20 border-b pt-[env(safe-area-inset-top)] transition-[background-color,border-color,backdrop-filter] duration-200 ${
          scrolled ? "border-border bg-background/80 backdrop-blur-md" : "border-transparent bg-background/70 backdrop-blur-sm"
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link href="/" className="inline-flex shrink-0 items-center" aria-label="sigila, página inicial">
            <Logo className="h-7 sm:h-8" />
          </Link>
          <nav className="flex flex-1 items-center gap-4 text-base text-text-secondary" aria-label="Nesta página">
            <div className="hidden items-center gap-4 md:flex">
              <a className="transition-colors duration-200 hover:text-text-primary" href="#como-funciona">
                Como funciona
              </a>
              <a className="transition-colors duration-200 hover:text-text-primary" href="#precos">
                Preços
              </a>
              <a className="transition-colors duration-200 hover:text-text-primary" href="#perguntas">
                Perguntas
              </a>
            </div>
            <details className="relative md:hidden">
              <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-[40px] px-3 [&::-webkit-details-marker]:hidden">
                Menu
              </summary>
              <div className="absolute left-0 z-30 mt-2 grid min-w-48 gap-1 rounded-2xl border border-border bg-surface p-2 shadow-md">
                <a className="min-h-11 rounded-xl px-3 py-2 hover:bg-fill" href="#como-funciona">
                  Como funciona
                </a>
                <a className="min-h-11 rounded-xl px-3 py-2 hover:bg-fill" href="#precos">
                  Preços
                </a>
                <a className="min-h-11 rounded-xl px-3 py-2 hover:bg-fill" href="#perguntas">
                  Perguntas
                </a>
              </div>
            </details>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/entrar" className="inline-flex min-h-11 items-center rounded-[40px] px-3 text-base text-text-secondary transition-colors duration-200 hover:text-text-primary">
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="press inline-flex min-h-11 items-center rounded-[40px] bg-primary px-4 text-base font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
            >
              <span className="sm:hidden">Testar</span>
              <span className="hidden sm:inline">Testar {TRIAL_DAYS} dias grátis</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="conteudo">
        <Suspense fallback={null}>
          <AccountDeletedNotice />
        </Suspense>
        <section className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-16 sm:py-24 md:grid-cols-[1.1fr_0.9fr]">
          <HeroCopy />
          <Reveal delay={0.08}>
            <AppMockup />
          </Reveal>
        </section>

        <section aria-label="Por que confiar" className="border-t border-border">
          <ul className="mx-auto grid max-w-5xl gap-4 px-4 py-8 sm:grid-cols-3">
            <li className="lift rounded-2xl border border-border bg-surface px-4 py-4">
              <SigilaLock open={lockOpen} size={48} label={lockOpen ? "Cofre aberto" : "Cofre fechado"} />
              <p className="mt-3 font-medium">Sigilo no aparelho</p>
              <p className="mt-1 text-base leading-7 text-text-secondary">A ficha é cifrada antes de sair daqui.</p>
            </li>
            {[
              ["Sem cartão", `${TRIAL_DAYS} dias de Pro para testar.`],
              ["Dados exportáveis", "Você baixa uma cópia e pode apagar a conta."],
            ].map(([title, text]) => (
              <li key={title} className="lift rounded-2xl border border-border bg-surface px-4 py-4">
                <p className="font-medium">{title}</p>
                <p className="mt-1 text-base leading-7 text-text-secondary">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="como-funciona" className="scroll-mt-28 border-t border-border">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:py-24">
            <Reveal>
              <h2 className="font-sans text-[length:var(--text-h3)] font-bold tracking-tight">Como funciona</h2>
            </Reveal>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {HOW_IT_WORKS.map((step, index) => (
                <li key={step.title} className="h-full">
                  <Reveal delay={index * 0.08} className="h-full">
                    <div className="lift h-full rounded-3xl border border-border bg-surface p-5">
                      <StepArt index={index} />
                      <p className="mt-4 text-sm font-medium text-accent">Passo {index + 1}</p>
                      <h3 className="mt-1 font-sans text-xl font-semibold tracking-tight">{step.title}</h3>
                      <p className="mt-2 text-base leading-7 text-text-secondary">{step.text}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:py-24">
            <h2 className="font-sans text-[length:var(--text-h3)] font-bold tracking-tight">O que cabe no dia</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((feature, index) => (
                <Reveal key={feature.title} delay={index * 0.08}>
                  <article className="lift h-full rounded-3xl border border-border bg-surface p-5">
                    <h3 className="font-sans text-xl font-semibold tracking-tight">{feature.title}</h3>
                    <p className="mt-2 text-base leading-7 text-text-secondary">{feature.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
            <p className="mt-8 text-base text-text-secondary">Estética, beleza, personal e terapeutas.</p>
          </div>
        </section>

        {SOCIAL_PROOF && (SOCIAL_PROOF.userCount > 0 || SOCIAL_PROOF.quotes.length > 0) ? (
          <section className="border-t border-border" aria-label="Quem usa">
            <div className="mx-auto max-w-5xl px-4 py-20">
              {SOCIAL_PROOF.userCount > 0 ? (
                <p className="font-sans text-[length:var(--text-h3)] font-bold tracking-tight">
                  {SOCIAL_PROOF.userCount} profissionais já usam o sigila.
                </p>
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
            <h2 className="font-sans text-[length:var(--text-h3)] font-bold tracking-tight">Sigilo, em linguagem simples</h2>
            <div className="mt-8 grid gap-4">
              <article className="rounded-3xl border border-border bg-surface p-5">
                <h3 className="font-sans text-xl font-semibold tracking-tight">O que acontece se eu trocar de celular?</h3>
                <p className="mt-2 text-base leading-7 text-text-secondary">
                  Você entra com o mesmo e-mail. A agenda e o caixa vêm junto. A senha do cofre você digita de novo
                  neste aparelho. Ela não fica salva na conta.
                </p>
              </article>
              <article className="rounded-3xl border border-border bg-surface p-5">
                <h3 className="font-sans text-xl font-semibold tracking-tight">E se eu esquecer a senha?</h3>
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
            <h2 className="text-center font-sans text-[length:var(--text-h3)] font-bold tracking-tight">Preços</h2>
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
            <h2 className="font-sans text-[length:var(--text-h3)] font-bold tracking-tight">Perguntas</h2>
            <FaqList questions={questions} />
            <div className="mt-14">
              <h2 className="font-sans text-[length:var(--text-h3)] font-bold tracking-tight">Comece pelo teste.</h2>
              <Link
                href="/cadastro"
                className="press mt-6 inline-flex min-h-11 items-center justify-center rounded-[40px] bg-primary px-5 text-lg font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
              >
                Testar {TRIAL_DAYS} dias grátis
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-8 text-base text-text-secondary">
          <Logo className="h-7" />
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

function HeroCopy() {
  const reduce = useReducedMotion();
  const body = (
    <>
      <p className="text-sm font-medium tracking-[0.14em] text-text-faint uppercase">Para quem atende por conta própria</p>
      <h1 className="mt-4 max-w-xl font-sans text-[length:var(--text-h1)] leading-[1.05] font-bold tracking-tight">
        agenda, fichas e caixa. com sigilo.
      </h1>
      <p className="mt-5 max-w-md text-lg leading-8 text-text-secondary">
        O dia, a ficha e o dinheiro do trabalho, sem misturar com as contas da casa.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link
          href="/cadastro"
          className="press inline-flex min-h-11 items-center justify-center rounded-[40px] bg-primary px-5 text-lg font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
        >
          Testar {TRIAL_DAYS} dias grátis
        </Link>
        <Link
          href="/demo"
          className="inline-flex min-h-11 items-center justify-center rounded-[40px] px-3 text-base font-semibold text-accent underline-offset-4 hover:underline"
        >
          Ver demonstração
        </Link>
      </div>
    </>
  );
  if (reduce) return <div>{body}</div>;
  return (
    <motion.div variants={list} initial="hidden" animate="show">
      <motion.p variants={item} className="text-sm font-medium tracking-[0.14em] text-text-faint uppercase">
        Para quem atende por conta própria
      </motion.p>
      <motion.h1 variants={titleItem} className="mt-4 max-w-xl font-sans text-[length:var(--text-h1)] leading-[1.05] font-bold tracking-tight">
        agenda, fichas e caixa. com sigilo.
      </motion.h1>
      <motion.p variants={item} className="mt-5 max-w-md text-lg leading-8 text-text-secondary">
        O dia, a ficha e o dinheiro do trabalho, sem misturar com as contas da casa.
      </motion.p>
      <motion.div variants={item} className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link
          href="/cadastro"
          className="press inline-flex min-h-11 items-center justify-center rounded-[40px] bg-primary px-5 text-lg font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover"
        >
          Testar {TRIAL_DAYS} dias grátis
        </Link>
        <Link
          href="/demo"
          className="inline-flex min-h-11 items-center justify-center rounded-[40px] px-3 text-base font-semibold text-accent underline-offset-4 hover:underline"
        >
          Ver demonstração
        </Link>
      </motion.div>
    </motion.div>
  );
}

function FaqList({ questions }: { questions: Array<{ q: string; a: string }> }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="mt-8 divide-y divide-border">
      {questions.map((item, index) => {
        const isOpen = open === index;
        return (
          <div key={item.q} className="py-1">
            <button
              type="button"
              className="flex min-h-11 w-full items-center justify-between gap-4 text-left text-lg font-medium"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : index)}
            >
              {item.q}
              <span aria-hidden="true" className="text-text-faint">
                {isOpen ? "–" : "+"}
              </span>
            </button>
            <div className="faq-panel" data-open={isOpen ? "true" : "false"}>
              <div>
                <p className="pb-3 text-base leading-7 text-text-secondary">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StepArt({ index }: { index: number }) {
  if (index === 0) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src="/brand/svg/icon-symbol.svg" alt="" width={48} height={48} />
    );
  }
  const common = { width: 72, height: 56, viewBox: "0 0 72 56", fill: "none", "aria-hidden": true } as const;
  return (
    <svg {...common}>
      <rect x="1" y="1" width="70" height="54" rx="12" stroke="currentColor" className="text-border" />
      {index === 1 ? (
        <>
          <rect x="12" y="14" width="28" height="28" rx="6" stroke="#B86F47" strokeWidth="1.6" />
          <path d="M20 28h12M26 22v12" stroke="currentColor" strokeWidth="1.6" />
        </>
      ) : null}
      {index === 2 ? (
        <>
          <rect x="12" y="16" width="34" height="24" rx="6" stroke="#B86F47" strokeWidth="1.6" />
          <path d="M12 24h34" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="38" cy="31" r="2" fill="#B86F47" />
        </>
      ) : null}
    </svg>
  );
}
