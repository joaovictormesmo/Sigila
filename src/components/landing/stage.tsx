import Link from "next/link";
import { IconArrow } from "@/components/landing/icons";

const ROWS = [
  { time: "09:00", title: "Retorno", meta: "60 min", tag: "em dia", live: false },
  { time: "14:00", title: "Horário novo", meta: "pedido pelo link", tag: "hoje", live: true },
  { time: "18:30", title: "Fechar o caixa", meta: "R$ 280 recebidos", tag: "caixa", live: false },
];

export function Stage() {
  return (
    <section id="hoje" className="lp-stage" aria-label="Visão de hoje">
      <span className="lp-dots" aria-hidden="true" />
      <div className="lp-stage-visual" aria-hidden="true">
        <div className="lp-demo">
          <div className="lp-demo-bar">
            <strong>Terça</strong>
            <span>3 itens no dia</span>
          </div>
          {ROWS.map((row) => (
            <div className="lp-demo-row" key={row.time}>
              <span className="lp-demo-time">{row.time}</span>
              <span>
                <b>{row.title}</b>
                <span>{row.meta}</span>
              </span>
              <span className="lp-pill" data-live={row.live ? "true" : undefined}>
                {row.tag}
              </span>
            </div>
          ))}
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
        <div className="lp-actions">
          <Link href="/cadastro" className="lp-press lp-btn lp-btn-primary">
            Criar conta <IconArrow />
          </Link>
          <a href="#painel" className="lp-press lp-btn lp-btn-ghost">
            Ver o painel
          </a>
        </div>
      </div>
    </section>
  );
}
