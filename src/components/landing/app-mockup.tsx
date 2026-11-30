"use client";

import { ExampleBadge } from "@/components/ui";
import { CountUp } from "@/components/motion/reveal";
import { DEMO_APPOINTMENTS, DEMO_SEED, summarize } from "@/lib/demo/ledger";
import { formatBRL } from "@/lib/money";

const money = summarize(DEMO_SEED);

export function AppMockup() {
  return (
    <figure className="relative mx-auto w-full max-w-sm">
      <svg
        viewBox="0 0 360 520"
        role="img"
        aria-labelledby="mockup-title mockup-desc"
        className="h-auto w-full"
      >
        <title id="mockup-title">Prévia do sigila</title>
        <desc id="mockup-desc">
          Agenda do dia, uma ficha cifrada e o caixa do mês, com o valor {formatBRL(money.atual.revenueCents)}.
        </desc>
        <rect x="8" y="8" width="344" height="504" rx="28" fill="#242220" stroke="#3e3a36" />
        <image href="/brand/svg/icon-symbol.svg" x="24" y="28" width="28" height="28" />
        <text x="60" y="48" fill="#f1ece6" fontSize="22" fontWeight="700" letterSpacing="-0.8">
          sigila
        </text>
        <text x="250" y="46" fill="#8faf9a" fontSize="12">
          EXEMPLO
        </text>

        <text x="28" y="88" fill="#a8988c" fontSize="13">
          Agenda de hoje
        </text>
        {DEMO_APPOINTMENTS.map((item, index) => {
          const y = 108 + index * 52;
          return (
            <g key={item.id}>
              <rect x="24" y={y} width="312" height="44" rx="12" fill="#2e2b28" />
              <text x="36" y={y + 27} fill="#a8988c" fontSize="13">
                {item.time}
              </text>
              <text x="92" y={y + 27} fill="#f1ece6" fontSize="14">
                {item.title}
              </text>
            </g>
          );
        })}

        <text x="28" y="286" fill="#a8988c" fontSize="13">
          Ficha
        </text>
        <rect x="24" y="298" width="312" height="64" rx="12" fill="#2e2b28" />
        <text x="36" y="326" fill="#f1ece6" fontSize="14">
          Ana · protegida
        </text>
        <text x="36" y="348" fill="#a8988c" fontSize="12" fontFamily="ui-monospace, monospace">
          ciphertext:v1:8f3a…c2e
        </text>

        <text x="28" y="394" fill="#a8988c" fontSize="13">
          Caixa do mês
        </text>
        <rect x="24" y="406" width="312" height="78" rx="12" fill="#2e2b28" />
        <text x="36" y="466" fill="#c9bdb2" fontSize="13">
          lucro {formatBRL(money.atual.profitCents)}
        </text>
      </svg>
      <p className="pointer-events-none absolute top-[78%] left-[10%] font-sans text-[clamp(1.35rem,4vw,1.7rem)] font-bold tracking-tight text-linen">
        <CountUp cents={money.atual.revenueCents} />
      </p>
      <figcaption className="sr-only">
        Mockup do aplicativo com agenda, ficha cifrada e caixa em {formatBRL(money.atual.revenueCents)}.
        <ExampleBadge />
      </figcaption>
    </figure>
  );
}
