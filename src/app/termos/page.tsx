import Link from "next/link";
import { SiteFrame } from "@/components/site-frame";
import { CONTROLLER, LEGAL_UPDATED_LABEL, TERMS_VERSION } from "@/lib/constants";
import { formatBRL } from "@/lib/money";
import { PLANS, TRIAL_DAYS } from "@/lib/plans/config";

export const metadata = {
  title: "Termos",
  description:
    "Termos de uso do Sigila: planos, teste, cancelamento, frase-senha, deveres sobre dados de clientes e foro.",
};

export default function TermsPage() {
  const freeClients = PLANS.gratis.clientLimit ?? 0;
  const freeReminders = PLANS.gratis.reminderLimitPerMonth ?? 0;
  const pro = PLANS.pro;
  const studio = PLANS.studio;

  return (
    <SiteFrame>
      <article className="max-w-3xl space-y-4 text-sm leading-7">
        <h1 className="font-sans font-bold tracking-tight text-4xl">Termos de uso</h1>
        <p>
          Estes termos regulam o uso do Sigila, em{" "}
          <a className="underline" href={CONTROLLER.site}>
            {CONTROLLER.site}
          </a>
          . Eles valem a partir de {LEGAL_UPDATED_LABEL}. A versão é {TERMS_VERSION}. Ao criar a
          conta e marcar o aceite, você concorda com estes termos e com a{" "}
          <Link className="underline" href="/privacidade">
            Política de Privacidade
          </Link>
          .
        </p>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Quem oferece</h2>
          <p>
            O Sigila é oferecido por {CONTROLLER.name}, pessoa física, CPF {CONTROLLER.cpf}. O
            contato é{" "}
            <a className="underline" href={`mailto:${CONTROLLER.email}`}>
              {CONTROLLER.email}
            </a>
            . Não há outra empresa entre você e esse responsável nesta versão.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">O que é o serviço</h2>
          <p>
            O Sigila é uma ferramenta para quem atende por conta própria organizar agenda, link de
            marcação, fichas, recebimentos e um controle simples de dinheiro. Os valores na tela
            estão em real. As datas seguem o fuso de Brasília.
          </p>
          <p>
            O controle de dinheiro é uma conta do mês: o que entrou, o material, o fiado, o
            pró-labore e a meta. Não é relatório contábil, não calcula imposto e não emite nota
            fiscal. Obrigações fiscais e profissionais continuam com você.
          </p>
          <p>
            O Sigila não substitui prontuário exigido por conselho de profissão, nem orientação de
            saúde, jurídica ou contábil.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">A conta é sua</h2>
          <p>
            Você informa nome, e-mail e uma senha de login com pelo menos 8 caracteres. A senha de
            login só entra na conta. Esta versão não tem tela de “esqueci minha senha”.
          </p>
          <p>
            No passo seguinte você cria a frase-senha do cofre. Ela não é a senha de login, não sai
            do navegador e não tem recuperação. Se a frase se perder, fichas, anotações, contatos
            cifrados e fotos ficam ilegíveis para sempre, inclusive para o suporte. O detalhe da
            cifra (PBKDF2, AES-GCM e a chave pública do link) está na{" "}
            <Link className="underline" href="/privacidade#cifra">
              Política de Privacidade
            </Link>
            .
          </p>
          <p>
            Você é responsável por guardar as duas senhas, por avisar se suspeitar de acesso indevido
            e por manter os dados da conta verdadeiros. A conta é individual. O plano Studio, que
            prevê mais de uma profissional, ainda não está à venda.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Planos e teste</h2>
          <p>Há três planos. Os preços abaixo são os que o site mostra em {LEGAL_UPDATED_LABEL}.</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <span className="font-medium">Grátis.</span> {formatBRL(0)}. Agenda, link de marcação,
              até {freeClients} clientes e até {freeReminders} lembretes de WhatsApp por mês. A tela
              completa da ficha, as fotos, os recebimentos, o financeiro e o pessoal são recursos do
              Pro: no Grátis essa parte abre só para leitura.
            </li>
            <li>
              <span className="font-medium">Pro.</span> {formatBRL(pro.monthlyCents)} por mês, ou{" "}
              {formatBRL(pro.annualPerMonthCents)} por mês no anual ({formatBRL(pro.annualCents)}{" "}
              cobrados uma vez no ano). Inclui o que está no Grátis, sem o teto de clientes e de
              lembretes, mais fichas e fotos cifradas, recebimentos, financeiro, pessoal e WhatsApp.
            </li>
            <li>
              <span className="font-medium">Studio.</span> Em breve, ainda sem contratação. A tela
              mostra {formatBRL(studio.monthlyCents)} por mês, ou {formatBRL(studio.annualPerMonthCents)}{" "}
              por mês no anual, para até {studio.seats} profissionais. Esse valor é informativo e
              pode mudar antes do lançamento. Enquanto estiver “em breve”, não dá para contratar.
            </li>
          </ul>
          <p>
            Toda conta nova ganha {TRIAL_DAYS} dias do plano Pro, sem cartão. A contagem começa
            quando a conta é criada. Quando os {TRIAL_DAYS} dias acabam, a conta volta para o
            Grátis. O que você já guardou continua salvo. Cliente além do limite do Grátis fica só
            para leitura. Encerrar o teste não gera multa e não apaga os dados, porque o teste não
            cobra.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Preço, cancelamento e arrependimento</h2>
          <p>
            Nesta versão, o botão de assinar não cobra. O aplicativo não chama Asaas nem Mercado
            Pago, mesmo que uma chave esteja configurada. Enquanto a cobrança automática não estiver
            ligada, não há mensalidade a pagar nem a estornar, e não há renovação automática.
          </p>
          <p>
            Quando a cobrança existir, o preço é o que estiver publicado na página de planos no
            momento do aceite. Podemos alterar o preço para períodos futuros, com aviso pelo e-mail
            da conta antes da renovação. O período já pago não muda no meio do caminho por causa de
            um reajuste.
          </p>
          <p>
            Você pode deixar de usar o Sigila quando quiser. Não há fidelidade nem multa de
            permanência. Apagar a conta em Ajustes encerra o acesso e remove os dados, como a
            política descreve. Para cancelar uma assinatura paga, quando a cobrança estiver ligada,
            escreva para {CONTROLLER.email}. O cancelamento impede a cobrança seguinte. O período já
            pago não é devolvido por este parágrafo, salvo o direito de arrependimento abaixo ou
            outro dever que a lei imponha.
          </p>
          <p>
            Contratação pela internet: você pode desistir do plano pago em 7 dias, contados do
            aceite dessa contratação, sem precisar justificar (art. 49 do Código de Defesa do
            Consumidor). Escreva para {CONTROLLER.email} dentro desse prazo. Devolvemos o que tiver
            sido pago por aquela contratação. O teste de {TRIAL_DAYS} dias não cobra, então não há
            valor a devolver enquanto você só estiver no teste.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">O que esta versão ainda não faz</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Não cobra assinatura sozinha e não recebe Pix ou cartão das suas clientes dentro do aplicativo.</li>
            <li>
              O recebimento é confirmação sua: Pix, cartão, dinheiro ou fiado. O Sigila não guarda
              número de cartão.
            </li>
            <li>
              Sem a API oficial do WhatsApp configurada, o lembrete vira um link para você enviar.
              Com a API configurada, a mensagem do horário segue pela Meta.
            </li>
            <li>Não há várias profissionais na mesma conta. O Studio permanece em breve.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Dados das suas clientes</h2>
          <p>
            Para os dados de quem você atende, você é a controladora e o Sigila é operador. Isso
            inclui o que você digita na ficha e o que a cliente envia pelo seu link. A{" "}
            <Link className="underline" href="/privacidade#papeis">
              Política de Privacidade
            </Link>{" "}
            separa o que fica cifrado do que o servidor consegue ver.
          </p>
          <p>Você se compromete a:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>ter base legal para cada dado que lançar, em especial nome, telefone, e-mail, endereço e horário;</li>
            <li>
              obter consentimento específico e destacado antes de guardar anamnese, foto ou outro
              dado de saúde, salvo hipótese legal que realmente se aplique à sua profissão (art. 11
              da LGPD);
            </li>
            <li>
              não usar o lembrete de WhatsApp para assunto diferente do horário marcado, a menos que
              tenha base própria para isso;
            </li>
            <li>
              não cadastrar criança ou adolescente sem o consentimento exigido pelo art. 14 da LGPD;
            </li>
            <li>
              atender os pedidos da própria cliente sobre acesso, correção e exclusão. O Sigila não
              consegue achar uma pessoa pelo nome, porque o nome está cifrado.
            </li>
          </ul>
          <p>
            O checkbox de ciência na ficha e no autocadastro registra a opção marcada. No
            autocadastro, o texto fica pendente, visível só para você, até você cifrar no cofre ou
            descartar. A frase-senha não vai para o servidor. O checkbox não prova, sozinho, quem
            estava na frente da tela e não substitui a sua avaliação da base legal.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Uso aceitável</h2>
          <p>Você não pode:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>usar a conta para fim ilícito, para invadir dado de outra pessoa ou para enviar mensagem enganosa;</li>
            <li>tentar quebrar a cifra, contornar o limite do plano ou acessar conta alheia;</li>
            <li>revender o acesso ou apresentar o Sigila como se fosse serviço de outra pessoa;</li>
            <li>subir conteúdo que você não tenha o direito de guardar.</li>
          </ul>
          <p>
            Podemos suspender o acesso diante de uso que coloque outras pessoas em risco ou que
            descumpra a lei, com aviso pelo e-mail da conta quando isso for possível sem agravar o
            risco. A exclusão da conta continua disponível para você em Ajustes.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">De quem é cada coisa</h2>
          <p>
            O nome Sigila, a interface e o código do serviço pertencem a {CONTROLLER.name}, ou a
            quem o licenciou. Você não adquire o código-fonte ao criar a conta.
          </p>
          <p>
            Os dados que você lança, inclusive as fichas, continuam seus (ou das suas clientes, na
            relação entre vocês). Você nos dá apenas a permissão necessária para hospedar esse
            conteúdo, já cifrado quando for o caso, com o fim de prestar o serviço. Não usamos a
            ficha para outra finalidade.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Disponibilidade e responsabilidade</h2>
          <p>
            O serviço depende de internet, do navegador e de fornecedores (hospedagem, banco e, se
            você ligar, WhatsApp). Buscamos manter o site no ar, mas não prometemos funcionamento
            ininterrupto. Pode haver pausa para correção ou falha desses fornecedores.
          </p>
          <p>Não respondemos por dano decorrente de:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>perda da frase-senha, ou de não ter exportado uma cópia legível enquanto ainda lembrava dela;</li>
            <li>dado de cliente lançado sem a base legal devida;</li>
            <li>decisão de atendimento, preço, diagnóstico ou obrigação fiscal tomada com base nas telas;</li>
            <li>uso dos números do financeiro como se fossem escrituração contábil;</li>
            <li>indisponibilidade do WhatsApp, do Supabase ou da Vercel.</li>
          </ul>
          <p>
            Na medida em que a lei permitir, a responsabilidade por danos diretos fica limitada ao
            valor que você tiver pago pelo Sigila nos 12 meses anteriores ao fato. No plano Grátis,
            como não há pagamento, essa quantia é zero. Essa limitação não afasta dever que a lei
            não deixa excluir, inclusive em caso de dolo ou de direito previsto no Código de Defesa
            do Consumidor.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Encerramento</h2>
          <p>
            Você apaga a conta em Ajustes. O login, a agenda, o financeiro e os arquivos saem do
            serviço, como a política descreve. Conteúdo que você não exportou, e conteúdo que a
            frase-senha perdida tornou ilegível, não é recuperado depois da exclusão.
          </p>
          <p>
            A versão dos termos aceita no cadastro fica registrada na conta ({TERMS_VERSION} nesta
            publicação). Se os termos mudarem de forma relevante, avisamos pelo e-mail da conta. O
            aplicativo ainda não bloqueia a sessão só porque a versão gravada é antiga. Mudança que
            precise de novo aceite será pedida antes de valer para aquela finalidade.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Lei e foro</h2>
          <p>
            Estes termos seguem as leis da República Federativa do Brasil, em especial o Código de
            Defesa do Consumidor, o Marco Civil da Internet e a LGPD, quando cada uma se aplicar.
          </p>
          <p>
            Fica eleito o foro da {CONTROLLER.forum} para conflitos destes termos. Essa escolha não
            tira o direito de a pessoa consumidora ajuizar no foro do próprio domicílio, quando a
            lei garantir isso (art. 101, I, do Código de Defesa do Consumidor), nem outra regra de
            foro que a lei não permita afastar.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Contato</h2>
          <p>
            {CONTROLLER.name}, pessoa física, CPF {CONTROLLER.cpf}.
            <br />
            E-mail:{" "}
            <a className="underline" href={`mailto:${CONTROLLER.email}`}>
              {CONTROLLER.email}
            </a>
            .
            <br />
            Vigência: {LEGAL_UPDATED_LABEL}. Versão {TERMS_VERSION}.
          </p>
          <p>
            Estes termos descrevem o uso do Sigila. Eles não são parecer jurídico sobre o caso
            concreto de cada profissão.
          </p>
        </section>
      </article>
    </SiteFrame>
  );
}
