import Link from "next/link";
import { IconArrow } from "@/components/landing/icons";

const CARDS = [
  {
    title: "Amanhã, 09:00",
    text: "Pedido pelo link. O nome da cliente chega cifrado.",
    href: "#painel",
    cta: "Ver na agenda",
  },
  {
    title: "Caixa do dia",
    text: "R$ 280 recebidos. O material do serviço já entra na conta.",
    href: "#caixa",
    cta: "Abrir o caixa",
  },
];

export function Stage() {
  return (
    <section id="hoje" className="lp-stage" aria-label="Hoje">
      <span className="lp-dots" aria-hidden="true" />
      <div className="lp-stage-visual" aria-hidden="true">
        <div className="lp-rays">
          <strong>SIGILA</strong>
          <span>painel do dia</span>
        </div>
      </div>
      <div className="lp-stage-copy">
        <p className="lp-kicker">
          <i className="lp-live-dot" />
          Hoje
        </p>
        <h1>O dia, o caixa e o que fica em sigilo.</h1>
        <p className="lp-lede">
          O Sigila junta a agenda, o que entrou no serviço e as contas da casa. Anotações e fotos
          sensíveis são cifradas neste navegador. O servidor guarda o texto ilegível.
        </p>
        <div className="lp-minis">
          {CARDS.map((card) => (
            <article key={card.title} className="lp-mini">
              <h2>{card.title}</h2>
              <p>{card.text}</p>
              <a href={card.href} className="lp-press lp-btn lp-btn-ghost">
                {card.cta}
              </a>
            </article>
          ))}
        </div>
        <div className="lp-actions">
          <Link href="/cadastro" className="lp-press lp-btn lp-btn-primary">
            Teste grátis de 14 dias <IconArrow />
          </Link>
          <Link href="/demo" className="lp-press lp-btn lp-btn-ghost">
            Ver a prévia
          </Link>
        </div>
      </div>
    </section>
  );
}
