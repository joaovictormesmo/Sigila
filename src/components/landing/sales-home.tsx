"use client";

import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { PricingTable } from "@/components/pricing/pricing-table";
import { PLANS, TRIAL_DAYS } from "@/lib/plans/config";
import { formatBRL } from "@/lib/money";

const FEATURES = [
  {
    title: "Agenda e link de marcação",
    text: "O horário do dia e um link para a cliente marcar, sem planilha.",
    icon: "calendar" as const,
  },
  {
    title: "Fichas com criptografia",
    text: "Anotações e fotos são cifradas neste aparelho. O servidor guarda só o texto ilegível.",
    icon: "lock" as const,
  },
  {
    title: "Recebimentos e fiado",
    text: "Pix, cartão, dinheiro ou o que ficou para receber, no próprio atendimento.",
    icon: "wallet" as const,
  },
  {
    title: "Negócio separado do pessoal",
    text: "O que entrou no serviço não se mistura com as contas da casa nem com o pró-labore.",
    icon: "split" as const,
  },
];

export function SalesHome() {
  const pro = PLANS.pro;
  const questions = [
    {
      q: "O teste pede cartão?",
      a: `Não. São ${TRIAL_DAYS} dias do plano Pro, sem cartão.`,
    },
    {
      q: "O que acontece quando o teste acaba?",
      a: "A conta volta para o Grátis. O que você já guardou continua lá. Se passou do limite do Grátis, o excedente fica só para leitura.",
    },
    {
      q: "E se eu não quiser continuar?",
      a: "No teste não há cobrança para cancelar. Sem assinar, você fica no Grátis. Nada é apagado por isso.",
    },
    {
      q: "Quem consegue ler as fichas?",
      a: "Só quem tem a senha do cofre neste aparelho. O servidor guarda o texto cifrado. Sem a senha, nem o Sigila abre.",
    },
    {
      q: "Como pago o plano?",
      a: `O Pro custa ${formatBRL(pro.monthlyCents)} por mês, ou ${formatBRL(pro.annualPerMonthCents)} por mês no anual (${formatBRL(pro.annualCents)} no ano). A cobrança automática ainda não está ligada: o botão de assinar avisa isso, em vez de cobrar.`,
    },
  ];

  return (
    <div className="min-h-full scroll-smooth bg-paper text-ink motion-reduce:scroll-auto">
      <header className="sticky top-0 z-10 border-b border-line/80 bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:gap-6">
          <Link href="/" className="inline-flex items-center gap-2 text-ink" aria-label="Sigila, página inicial">
            <Mark />
            <span className="font-serif text-xl tracking-tight">Sigila</span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-ink-soft sm:flex" aria-label="Nesta página">
            <a href="#como-funciona" className="hover:text-ink">
              Como funciona
            </a>
            <a href="#precos" className="hover:text-ink">
              Preços
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link href="/entrar" className="rounded-full px-3 py-2 text-sm text-ink-soft hover:text-ink">
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="rounded-full bg-pine px-3 py-2 text-sm font-medium text-paper sm:px-4"
            >
              Começar teste grátis
            </Link>
          </div>
        </div>
        <nav className="flex justify-center gap-6 border-t border-line/70 px-4 py-2 text-sm text-ink-soft sm:hidden" aria-label="Nesta página">
          <a href="#como-funciona">Como funciona</a>
          <a href="#precos">Preços</a>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-16 sm:py-24 md:grid-cols-[1.15fr_0.85fr] md:py-28">
          <Reveal>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-text-faint">Para quem atende por conta própria</p>
            <h1 className="mt-4 max-w-xl font-serif text-4xl leading-[1.15] tracking-tight sm:text-5xl">
              Agenda, clientes e dinheiro do seu negócio num só lugar, com sigilo.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-ink-soft">
              O dia, a ficha e o caixa, sem misturar com as contas da casa.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/cadastro"
                className="inline-flex h-12 items-center justify-center rounded-full bg-pine px-5 text-sm font-semibold text-paper"
              >
                Testar {TRIAL_DAYS} dias grátis, sem cartão
              </Link>
              <Link href="/demo" className="inline-flex h-12 items-center justify-center px-3 text-sm font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline">
                Ver demonstração
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <HeroSketch />
          </Reveal>
        </section>

        <section id="como-funciona" className="scroll-mt-28 border-t border-line/80">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:py-24">
            <Reveal>
              <h2 className="font-serif text-3xl tracking-tight">O que o Sigila faz</h2>
            </Reveal>
            <div className="mt-10 grid gap-10 sm:grid-cols-2">
              {FEATURES.map((feature, index) => (
                <Reveal key={feature.title} delay={index * 0.04}>
                  <article className="max-w-md">
                    <FeatureIcon name={feature.icon} />
                    <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-ink-soft">{feature.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
            <Reveal>
              <p className="mt-14 text-sm text-ink-soft">Estética, beleza, personal e terapeutas.</p>
            </Reveal>
          </div>
        </section>

        <section id="precos" className="scroll-mt-28 border-t border-line/80">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:py-24">
            <Reveal>
              <h2 className="text-center font-serif text-3xl tracking-tight">Preços</h2>
              <p className="mx-auto mt-3 max-w-lg text-center text-sm leading-6 text-ink-soft">
                {TRIAL_DAYS} dias de Pro, sem cartão. Quando o teste acaba, a conta segue no Grátis.
              </p>
              <div className="mt-10">
                <PricingTable />
              </div>
            </Reveal>
          </div>
        </section>

        <section className="border-t border-line/80">
          <div className="mx-auto max-w-2xl px-4 py-20 sm:py-24">
            <Reveal>
              <h2 className="font-serif text-3xl tracking-tight">Sigilo</h2>
              <div className="mt-5 space-y-3 text-sm leading-7 text-ink-soft">
                <p>Anotações e fotos da ficha são cifradas neste aparelho, antes de saírem daqui.</p>
                <p>A senha do cofre não é enviada. Se você a perder, nem o Sigila consegue abrir o texto.</p>
                <p>Dá para exportar os seus dados e apagar a conta.</p>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="border-t border-line/80">
          <div className="mx-auto max-w-2xl px-4 py-20 sm:py-24">
            <Reveal>
              <h2 className="font-serif text-3xl tracking-tight">Perguntas</h2>
              <div className="mt-8 divide-y divide-line">
                {questions.map((item) => (
                  <details key={item.q} className="group py-4">
                    <summary className="cursor-pointer list-none text-base font-medium [&::-webkit-details-marker]:hidden">
                      <span className="flex items-center justify-between gap-4">
                        {item.q}
                        <span aria-hidden="true" className="text-text-faint group-open:hidden">
                          +
                        </span>
                        <span aria-hidden="true" className="hidden text-text-faint group-open:inline">
                          –
                        </span>
                      </span>
                    </summary>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-ink-soft">{item.a}</p>
                  </details>
                ))}
              </div>
            </Reveal>
            <Reveal>
              <div className="mt-14">
                <h2 className="font-serif text-3xl tracking-tight">Comece pelo teste.</h2>
                <Link
                  href="/cadastro"
                  className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-pine px-5 text-sm font-semibold text-paper"
                >
                  Testar {TRIAL_DAYS} dias grátis, sem cartão
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-line/80">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-8 text-sm text-ink-soft">
          <span className="font-serif text-base text-ink">Sigila</span>
          <Link href="/privacidade" className="underline-offset-4 hover:text-ink hover:underline">
            Privacidade
          </Link>
          <Link href="/termos" className="underline-offset-4 hover:text-ink hover:underline">
            Termos
          </Link>
          <Link href="/privacidade#cookies" className="underline-offset-4 hover:text-ink hover:underline">
            Cookies
          </Link>
        </div>
      </footer>
    </div>
  );
}

function HeroSketch() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-sm">
      <div className="rounded-[28px] border border-line bg-surface px-6 py-7">
        <div className="flex items-center justify-between text-xs tracking-wide text-text-faint">
          <span>Ilustração</span>
          <Mark />
        </div>
        <div className="mt-10 space-y-3">
          <div className="h-2.5 w-2/3 rounded-full bg-fill" />
          <div className="h-2.5 w-full rounded-full bg-fill" />
          <div className="h-2.5 w-4/5 rounded-full bg-fill" />
        </div>
        <div className="mt-10 grid grid-cols-3 gap-2 text-center text-[11px] text-ink-soft">
          {["Agenda", "Ficha", "Caixa"].map((label) => (
            <div key={label} className="rounded-2xl bg-paper px-2 py-4">
              {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-ink">
      <rect x="4" y="10" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 10V8a4 4 0 0 1 8 0v2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function FeatureIcon({ name }: { name: (typeof FEATURES)[number]["icon"] }) {
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true } as const;
  return (
    <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-surface text-ink shadow-[0_0_0_1px_var(--color-border)]">
      {name === "calendar" ? (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8 3.5V7M16 3.5V7M4 10h16" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      ) : null}
      {name === "lock" ? <Mark /> : null}
      {name === "wallet" ? (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3 10h18" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="16.5" cy="14.5" r="1" fill="currentColor" />
        </svg>
      ) : null}
      {name === "split" ? (
        <svg {...common}>
          <rect x="3.5" y="5" width="7" height="14" rx="1.6" stroke="currentColor" strokeWidth="1.6" />
          <rect x="13.5" y="5" width="7" height="14" rx="1.6" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      ) : null}
    </span>
  );
}
