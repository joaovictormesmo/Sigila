import { DraftBanner, SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Termos" };

export default function TermsPage() {
  return (
    <SiteFrame>
      <DraftBanner />
      <article className="max-w-3xl space-y-4 text-sm leading-7">
        <h1 className="font-serif text-4xl">Termos de uso</h1>
        <p>
          Rascunho dos termos do Sigila, serviço de agenda e financeiro para profissionais
          autônomas, oferecido por [PREENCHER]. Não use este texto em produção sem revisão.
        </p>
        <h2 className="pt-2 font-serif text-2xl">A conta é sua</h2>
        <p>
          Você é responsável pelos dados das suas clientes, inclusive pela base legal para guardar
          anamnese e fotos. O Sigila é a ferramenta. A frase-senha do cofre também é sua. Não existe
          recuperação: se a frase se perder, fichas e fotos ficam ilegíveis para sempre, inclusive
          para o suporte.
        </p>
        <h2 className="pt-2 font-serif text-2xl">O que esta versão ainda não faz</h2>
        <p>
          Não há cobrança automática por Pix, Asaas ou Mercado Pago. O lembrete de WhatsApp, sem
          a API oficial configurada, é um link para você enviar. Os números do financeiro são uma
          conta simples do mês, não um relatório contábil.
        </p>
        <h2 className="pt-2 font-serif text-2xl">Encerramento</h2>
        <p>
          Você pode apagar a conta em Ajustes. O texto vigente no momento do cadastro fica
          registrado com a versão {`rascunho-2026-11`}.
        </p>
      </article>
    </SiteFrame>
  );
}
