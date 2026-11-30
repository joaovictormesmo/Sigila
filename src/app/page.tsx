import Link from "next/link";
import { SiteFrame } from "@/components/site-frame";

export default function HomePage() {
  return (
    <SiteFrame>
      <section className="grid items-end gap-10 py-8 md:grid-cols-[1.2fr_0.8fr] md:py-16">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-clay-deep">
            Para quem atende sozinha
          </p>
          <h1 className="mt-3 max-w-xl font-serif text-5xl leading-[1.05] tracking-tight md:text-6xl">
            A agenda e o caixa do estúdio, com as fichas em sigilo.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-ink-soft">
            Manicure, estética, personal e terapia. A cliente marca o horário. Você vê o lucro do
            mês e o que ainda está fiado. Anamnese e fotos são cifradas neste navegador — o banco
            não lê.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/cadastro" className="rounded-full bg-pine px-5 py-3 text-sm font-medium text-white">
              Criar minha conta
            </Link>
            <Link href="/entrar" className="rounded-full border border-line bg-card px-5 py-3 text-sm font-medium">
              Já tenho conta
            </Link>
          </div>
        </div>
        <div className="rounded-3xl border border-line bg-card p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.16em] text-ink-soft">Ilustração · hoje</p>
          <p className="mt-1 font-serif text-2xl">Terça, 14h</p>
          <ul className="mt-4 grid gap-3 text-sm">
            <li className="rounded-2xl bg-moss px-3 py-3">
              <span className="font-medium">14:00 · Manicure</span>
              <span className="mt-1 block text-ink-soft">Nome protegido pelo cofre</span>
            </li>
            <li className="rounded-2xl bg-paper px-3 py-3">
              <span className="font-medium">15:30 · Escova</span>
              <span className="mt-1 block text-ink-soft">Pix confirmado · R$ 120,00</span>
            </li>
            <li className="rounded-2xl bg-warn-bg px-3 py-3 text-warn">
              <span className="font-medium">17:00 · Fiado</span>
              <span className="mt-1 block">R$ 80,00 ainda a receber</span>
            </li>
          </ul>
        </div>
      </section>
      <section className="grid gap-4 pb-8 md:grid-cols-3">
        {[
          ["Link de agendamento", "A cliente escolhe o serviço e um horário livre. O nome dela chega cifrado."],
          ["Cofre da ficha", "A frase-senha vira a chave no seu celular. Sem ela, ninguém abre a anamnese."],
          ["Dois caixas", "O lucro do serviço fica separado do pró-labore e das contas da casa."],
        ].map(([title, text]) => (
          <article key={title} className="rounded-3xl border border-line bg-card p-5">
            <h2 className="font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{text}</p>
          </article>
        ))}
      </section>
    </SiteFrame>
  );
}
