import { DraftBanner, SiteFrame } from "@/components/site-frame";

export const metadata = { title: "Privacidade" };

export default function PrivacyPage() {
  return (
    <SiteFrame>
      <DraftBanner />
      <article className="max-w-3xl space-y-4 text-sm leading-7">
        <h1 className="font-serif text-4xl">Política de privacidade</h1>
        <p>
          Este texto é um rascunho para o Sigila, operado por [PREENCHER nome e CPF/CNPJ]. Ele não
          substitui orientação jurídica.
        </p>
        <h2 className="pt-2 font-serif text-2xl">O que guardamos</h2>
        <p>
          Da profissional: nome, e-mail, telefone do estúdio, serviços, agenda, recebimentos e
          lançamentos pessoais. Da cliente: nome, telefone, anotações de anamnese e fotos. Os dados
          sensíveis da cliente são cifrados no navegador antes de chegar ao banco.
        </p>
        <h2 className="pt-2 font-serif text-2xl">A frase-senha não tem recuperação</h2>
        <p>
          A chave das fichas nasce de uma frase que só você conhece. Ela não é a senha de login e
          não é enviada ao Supabase. Se você perder a frase, as fichas e as fotos ficam ilegíveis
          para sempre. Nem o suporte do Sigila consegue abrir. Exporte uma cópia legível enquanto
          ainda lembra da frase, se quiser uma reserva fora do app.
        </p>
        <h2 className="pt-2 font-serif text-2xl">Quem mais vê algum dado</h2>
        <p>
          O Supabase guarda o banco e os arquivos cifrados. A Vercel entrega o site. Se você
          configurar a API oficial do WhatsApp, o número da cliente passa pelo nosso servidor só
          na hora de enviar o lembrete. Sem essa configuração, o app só monta um link wa.me no seu
          navegador.
        </p>
        <h2 className="pt-2 font-serif text-2xl">Seus direitos</h2>
        <p>
          Em Ajustes dá para baixar seus dados e apagar a conta. Também é possível pedir correção
          pelo e-mail [PREENCHER]. A base legal pretendida, sujeita a revisão, é a execução do
          serviço e o consentimento marcado no cadastro.
        </p>
      </article>
    </SiteFrame>
  );
}
