import Link from "next/link";
import { SiteFrame } from "@/components/site-frame";
import { CONTROLLER, LEGAL_UPDATED_LABEL, TERMS_VERSION } from "@/lib/constants";

export const metadata = {
  title: "Privacidade",
  description:
    "Política de privacidade do Sigila: dados tratados, cifra no navegador, bases da LGPD, direitos e contato do encarregado.",
};

export default function PrivacyPage() {
  return (
    <SiteFrame>
      <article className="max-w-3xl space-y-4 text-sm leading-7">
        <h1 className="font-sans font-bold tracking-tight text-4xl">Política de privacidade</h1>
        <p>
          Esta política explica, em linguagem direta, como o Sigila trata dados pessoais. Ela vale a
          partir de {LEGAL_UPDATED_LABEL} e descreve o aplicativo como ele funciona nesta data, em{" "}
          <a className="underline" href={CONTROLLER.site}>
            {CONTROLLER.site}
          </a>
          . A versão deste texto é {TERMS_VERSION}. No cadastro, essa versão fica gravada na conta.
        </p>
        <p>
          O Sigila é uma ferramenta de agenda, fichas e controle simples de dinheiro para quem atende
          por conta própria. Não vendemos dados pessoais, não fazemos anúncio com eles e não os
          usamos para treinar modelo de inteligência artificial.
        </p>
        <nav aria-label="Nesta página" className="flex flex-wrap gap-x-4 gap-y-1">
          <a className="underline" href="#quem">
            Quem responde
          </a>
          <a className="underline" href="#papeis">
            Dois papéis
          </a>
          <a className="underline" href="#conta">
            Dados da conta
          </a>
          <a className="underline" href="#clientes">
            Dados das clientes
          </a>
          <a className="underline" href="#cifra">
            Frase-senha
          </a>
          <a className="underline" href="#operadores">
            Operadores
          </a>
          <a className="underline" href="#cookies">
            Cookies
          </a>
          <a className="underline" href="#direitos">
            Direitos
          </a>
          <a className="underline" href="#retencao">
            Retenção
          </a>
        </nav>

        <section className="space-y-3" id="quem">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Quem é o responsável</h2>
          <p>
            O controlador dos dados da sua conta no Sigila é {CONTROLLER.name}, pessoa física,
            CPF {CONTROLLER.cpf}. Controlador é quem decide por que e como esses dados são usados.
          </p>
          <p>
            O e-mail de contato, que também é o canal do encarregado, é{" "}
            <a className="underline" href={`mailto:${CONTROLLER.email}`}>
              {CONTROLLER.email}
            </a>
            . Encarregado é a pessoa que recebe pedidos de titulares e da Autoridade Nacional de
            Proteção de Dados (ANPD). Neste serviço, o canal do encarregado é esse e-mail.
          </p>
          <p>
            A Lei nº 13.709/2018 (Lei Geral de Proteção de Dados, LGPD) é a lei brasileira que rege
            este tratamento. O site é entregue em português, no fuso de Brasília, com valores em real.
          </p>
        </section>

        <section className="space-y-3" id="papeis">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Dois papéis diferentes</h2>
          <p>
            Há dois conjuntos de dados, e a responsabilidade não é a mesma nos dois.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <span className="font-medium">Dados da conta.</span> Nome, e-mail, senha de login,
              estúdio, plano e o material do cofre. Aqui o Sigila ({CONTROLLER.name}) é o
              controlador.
            </li>
            <li>
              <span className="font-medium">Dados de quem você atende.</span> Fichas, fotos,
              contatos, horários e recebimentos das suas clientes. Aqui você é a controladora: você
              decide cadastrar, o que escrever e por quanto tempo guardar. O Sigila é operador: trata
              esses dados para prestar o serviço, seguindo o uso que você faz da ferramenta.
            </li>
          </ul>
          <p>
            Operador é quem trata dados em nome do controlador. O Sigila não usa a ficha da cliente
            para finalidade própria. Também não consegue ler o que está cifrado, como a seção da
            frase-senha explica.
          </p>
        </section>

        <section className="space-y-3" id="conta">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Dados da conta e por que os usamos</h2>
          <p>
            A base legal citada abaixo é o art. 7º da LGPD. Inciso V é a execução de contrato ou de
            procedimento pedido por você. Inciso II é o cumprimento de obrigação legal. Inciso IX é o
            legítimo interesse, usado aqui só para segurança da conta.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">Acesso</h3>
          <ul className="list-disc space-y-2 pl-5">
            <li>Nome e e-mail, para criar a conta, entrar e enviar aviso sobre o serviço.</li>
            <li>
              Senha de login. Ela fica no serviço de autenticação (Supabase Auth), protegida por esse
              provedor. O Sigila não vê a senha em texto puro e não a guarda na tabela das fichas.
            </li>
            <li>
              Data e versão do aceite desta política e dos termos, para registrar que você concordou
              no cadastro.
            </li>
          </ul>
          <p>
            Finalidade: abrir e manter a conta. Base: art. 7º, V. O registro do aceite também atende
            ao dever de documentar o consentimento e as operações de tratamento (art. 7º, II, junto
            com os arts. 8º e 37).
          </p>
          <p>
            Esta versão não tem tela de “esqueci minha senha”. A senha de login e a frase-senha do
            cofre são coisas diferentes. A frase-senha não pode ser redefinida por ninguém.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">Estúdio, agenda e plano</h3>
          <ul className="list-disc space-y-2 pl-5">
            <li>Nome do estúdio, profissão, telefone do estúdio, link público e expediente.</li>
            <li>Serviços: nome, duração, preço e custo de material.</li>
            <li>
              Plano (Grátis, Pro ou Studio), período mensal ou anual, situação do teste e as datas de
              início e fim dos 14 dias.
            </li>
            <li>
              Recebimentos que você lança: valor, forma (Pix, cartão, dinheiro ou fiado), situação,
              data e uma observação. “Cartão” aqui é só um rótulo de que o pagamento aconteceu fora
              do Sigila.
            </li>
            <li>
              Financeiro pessoal: pró-labore, contas da casa (descrição, categoria, valor e
              vencimento) e a meta do mês.
            </li>
          </ul>
          <p>
            Finalidade: mostrar a agenda, o link de marcação, o caixa e o plano contratado ou em
            teste. Base: art. 7º, V. O telefone do estúdio é opcional. O financeiro pessoal só existe
            se você usar essa tela.
          </p>
          <p>
            O Sigila não pede número de cartão, validade, código de segurança nem dados bancários.
            Nesta versão o botão de assinar não cobra, e o aplicativo não envia pagamento ao Asaas
            nem ao Mercado Pago, mesmo que uma chave desses serviços esteja no servidor.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">Material do cofre</h3>
          <p>
            Guardamos o sal, o número de voltas do PBKDF2, a chave pública e a chave privada já
            cifrada. Isso serve para o seu navegador refazer a chave e para a página pública cifrar
            o contato de quem agenda. Base: art. 7º, V. A frase-senha não tem coluna no banco e não
            é enviada.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">Dados técnicos de segurança</h3>
          <p>
            O Supabase e a Vercel podem registrar dados técnicos do acesso, como endereço IP, data e
            identificador do navegador, para manter a sessão e proteger a conta. O Sigila não tem
            tela de rastreamento, pixel de anúncio nem ferramenta de audiência. Base: art. 7º, IX,
            limitado à segurança, e art. 7º, V, na parte necessária para o login funcionar.
          </p>
          <p>
            Não tomamos decisão automatizada que produza efeito jurídico sobre você, como recusa de
            crédito ou perfil de consumo (art. 20). O teto do plano Grátis é uma regra de produto,
            não um perfil.
          </p>
          <p>
            O botão “Carregar exemplo” grava linhas fictícias, marcadas como exemplo, para você ver
            as telas. Não são clientes reais. Dá para apagar.
          </p>
        </section>

        <section className="space-y-3" id="clientes">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Dados de quem você atende</h2>
          <p>
            Se a pessoa foi cadastrada por você, ou pediu horário no seu link, você é a controladora
            desses dados. O Sigila é operador. A base legal perante a cliente é sua. A lista abaixo
            diz o que o sistema guarda e qual base costuma caber, para você conferir o seu caso. Ela
            não substitui a sua avaliação.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">O que fica cifrado, ilegível para o Sigila</h3>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Na ficha, depois de cifrada: nome, WhatsApp, anamnese e observações. E-mail, data de
              nascimento e endereço só entram se já tiverem sido informados. A ficha nova não pede
              e-mail.
            </li>
            <li>No horário: o contato (nome, WhatsApp e e-mail opcional) e as anotações.</li>
            <li>Nas fotos: o arquivo da imagem e o nome do arquivo. O armazenamento vê só um bloco cifrado.</li>
          </ul>
          <p>
            Finalidade, do seu lado: organizar o atendimento, lembrar o histórico e guardar o que a
            cliente combinou com você. Para nome, telefone, e-mail, nascimento, endereço e horário, a
            base usual é a execução do serviço que a cliente pediu (art. 7º, V) ou o consentimento
            (art. 7º, I), se você preferir apoiar o tratamento nisso.
          </p>
          <p>
            Anamnese e fotos podem revelar dado sobre saúde. Dado de saúde é dado pessoal sensível
            (art. 5º, II). O tratamento de dado sensível segue o art. 11, que é mais estreito. Na
            maior parte dos casos, a base adequada é o consentimento específico e destacado da
            cliente (art. 11, I). Há hipóteses do art. 11, II, para profissionais e serviços de
            saúde. Saber se a sua profissão se enquadra é decisão sua, não do Sigila.
          </p>
          <p>
            A ficha e o link de autocadastro têm um checkbox de ciência. Ele fica dentro do registro:
            cifrado, quando a ficha já está no cofre; em texto, só enquanto o cadastro está pendente.
            A caixa não identifica quem marcou e não substitui a sua avaliação da base legal. Antes
            de lançar anamnese, foto ou outro dado sensível, confirme você mesma essa base. Os{" "}
            <Link className="underline" href="/termos">
              Termos de Uso
            </Link>{" "}
            tratam isso como dever de quem usa a conta.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">O que o servidor consegue ver</h3>
          <ul className="list-disc space-y-2 pl-5">
            <li>Dia e hora do atendimento, situação (agendado, concluído, cancelado ou faltou), serviço, preço e custo de material.</li>
            <li>O identificador da ficha, sem o nome.</li>
            <li>
              O autocadastro ainda não guardado no cofre: nome, WhatsApp, anamnese e observações, em
              texto, por no máximo 14 dias. Só a profissional daquele estúdio lê e apaga essa fila.
            </li>
            <li>O recebimento ligado àquele horário: valor, rótulo da forma de pagamento e situação.</li>
            <li>
              O rastro do lembrete: se foi gerado um link, se a API chegou a enviar ou se falhou, e
              quando. O número de WhatsApp não fica nessa tabela.
            </li>
          </ul>
          <p>
            Esses campos existem para a agenda, o caixa, o limite de lembretes e a fila do
            autocadastro. Perante
            a cliente, a base usual continua sendo o serviço que ela marcou (art. 7º, V). O Sigila os
            trata como operador, para executar o contrato com você.
          </p>
          <p>
            No link público aparecem o nome do estúdio, a profissão, os serviços, os preços, o
            expediente e os intervalos já ocupados. O nome de quem marcou não aparece nessa lista.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">WhatsApp</h3>
          <p>
            O botão de lembrete monta uma mensagem sobre o horário marcado: nome da cliente, nome do
            estúdio, serviço e data. Não é ferramenta de campanha. O telefone já foi aberto no seu
            navegador e, ao apertar o botão, segue para o servidor do Sigila junto com o texto.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Sem a API oficial configurada, o servidor só devolve um link wa.me. O número não é
              gravado e não é enviado pelo Sigila à Meta. Se você abrir o link, a conversa segue
              pelo seu próprio WhatsApp.
            </li>
            <li>
              Com a API oficial do WhatsApp (Cloud API da Meta) configurada, o servidor envia o
              número e o texto à Meta para ela entregar a mensagem. Aí a Meta trata esses dados como
              operadora daquela etapa.
            </li>
          </ul>
          <p>
            Um lembrete do horário que a cliente pediu cabe, em geral, na execução desse serviço
            (art. 7º, V). Mensagem que saia desse assunto precisa de base própria, em geral
            consentimento. Quem dispara o botão é você.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">Pedido feito no link público</h3>
          <p>
            Quem agenda informa nome, WhatsApp e, se quiser, uma observação. O telefone, o nome
            completo e a observação são cifrados no aparelho dela, com a chave pública do estúdio,
            antes de saírem do navegador. A finalidade é marcar o horário. A base, na relação entre
            o estúdio e a cliente, é o pedido de agendamento (art. 7º, V). O aviso na própria página
            diz isso e aponta para esta política. O primeiro nome da cliente segue em texto só para
            avisar a profissional da reserva; o e-mail desse aviso é enviado pela Resend.
          </p>
          <h3 className="pt-1 font-sans font-semibold tracking-tight text-xl">Autocadastro da ficha</h3>
          <p>
            O endereço /c/seu-estudio é outra página. A cliente informa nome, WhatsApp e a anamnese,
            marca a ciência do atendimento e aceita o aviso. Esse formulário não pede e-mail.
          </p>
          <p>
            Esse envio ainda não passa pelo cofre: a cliente não tem a frase-senha, e a frase não é
            enviada ao servidor. O banco guarda o texto numa fila de cadastro pendente, por até 14
            dias. A trava é o RLS: só a profissional daquele estúdio lê e apaga. O link público não
            devolve essa lista.
          </p>
          <p>
            Quando ela abre o cofre em Fichas e toca em guardar, o navegador cifra com o mesmo
            AES-GCM de sempre e apaga o texto pendente. A partir daí o Sigila volta a ver só o bloco
            cifrado. Se ela descartar, o texto sai sem entrar no cofre. Para nome e telefone, a base
            usual, na relação do estúdio com a cliente, é o pedido de atendimento (art. 7º, V). Para
            a anamnese, a base usual é o consentimento que ela marcou no próprio link (art. 11, I).
          </p>
        </section>

        <section className="space-y-3" id="cifra">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">A frase-senha e a cifra no navegador</h2>
          <p>
            As fichas já guardadas, as fotos, as anotações e o contato do agendamento são cifrados
            no navegador, antes de chegar ao banco. O autocadastro é a exceção temporária: o texto
            só existe até entrar no cofre. A frase-senha não é a senha de login. Ela não é digitada no
            cadastro, não viaja na rede e não fica gravada em cookie nem em localStorage. A chave
            resultante fica só na memória da aba. Atualizar a página pede a frase de novo. Isso é de
            propósito.
          </p>
          <p>O caminho, em linguagem simples, é este:</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              A frase passa por PBKDF2 com SHA-256, 210 mil voltas e um sal aleatório. Vira uma
              chave AES de 256 bits. As muitas voltas existem para dificultar a adivinhação.
            </li>
            <li>
              Com essa chave, o navegador cifra em AES-GCM a chave privada e, depois, o conteúdo das
              fichas, anotações e fotos. Cada gravação usa um número aleatório novo. Se alguém
              alterar um byte no banco, a abertura falha.
            </li>
            <li>
              O navegador também cria um par de chaves RSA. A chave pública fica no banco para a
              página de agendamento. A chave privada só é salva depois de cifrada.
            </li>
            <li>
              Quem agenda pelo link não tem a sua frase. A página cifra telefone, nome completo e
              observação com a chave pública (RSA-OAEP de 2048 bits) e com AES-GCM. Só o cofre
              aberto com a sua frase lê esse contato.
            </li>
          </ol>
          <p>
            Para a ficha, a cifra acontece no seu aparelho e o servidor guarda só o texto ilegível.
            Para o agendamento público, a cliente cifra no aparelho dela e só você abre. O Sigila não
            tem cópia da frase, não tem porta dos fundos e não consegue decifrar para ajudar.
          </p>
          <p>
            Se você perder a frase-senha, as fichas, as anotações, os contatos cifrados e as fotos
            ficam ilegíveis para sempre. Nem {CONTROLLER.name}, nem o suporte, nem o Supabase
            recuperam esse conteúdo. Dá para apagar o que ficou ilegível. Não dá para ler. Enquanto
            você lembra da frase, pode baixar uma cópia legível em Ajustes, se quiser uma reserva
            fora do aplicativo. Esse arquivo sai em texto puro: guarde como documento clínico.
          </p>
          <p>
            O texto cifrado continua sendo dado pessoal, porque está ligado à conta, mesmo que
            ninguém no servidor consiga lê-lo.
          </p>
        </section>

        <section className="space-y-3" id="operadores">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Com quem os dados são compartilhados</h2>
          <p>
            Compartilhamos dados com operadores que hospedam ou entregam o serviço, e com autoridade
            quando a lei ou uma ordem válida exigir. Não vendemos lista de contatos. O que estiver
            cifrado segue cifrado: o operador de infraestrutura guarda o bloco, não o texto.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <span className="font-medium">Supabase.</span> Banco de dados, autenticação e
              armazenamento dos arquivos cifrados. É usado sempre. Empresa dos Estados Unidos. A
              região do projeto é escolhida na criação da conta (São Paulo é uma das opções). O
              lugar físico do projeto em produção não está fixado neste texto.
            </li>
            <li>
              <span className="font-medium">Vercel.</span> Hospedagem do site e entrega das páginas.
              É usada sempre. Empresa dos Estados Unidos. Pode tratar dados técnicos de acesso fora
              do Brasil.
            </li>
            <li>
              <span className="font-medium">Resend.</span> Envio do aviso de reserva para a
              profissional, com o primeiro nome da cliente, o serviço e o horário. Só quando o aviso
              está ligado. Empresa dos Estados Unidos.
            </li>
            <li>
              <span className="font-medium">Meta (WhatsApp Cloud API).</span> Só quando o envio
              oficial está configurado no servidor. Nesse caso, o número e o texto do lembrete são
              enviados à Meta. Sem essa configuração, o Sigila não manda o lembrete para a Meta.
            </li>
            <li>
              <span className="font-medium">Asaas e Mercado Pago.</span> Estão previstos para
              cobrança, quando a integração estiver ligada. Nesta versão, o código não chama a API
              deles e nenhum dado de pagamento é enviado, mesmo com chave preenchida. O Asaas é
              serviço brasileiro. O Mercado Pago atua no Brasil e faz parte de grupo internacional.
              Se a cobrança for ligada, esta política será atualizada caso o conjunto de dados mude.
            </li>
          </ul>
          <p>
            Fornecedor que trata dados fora do Brasil realiza transferência internacional (art. 33 da
            LGPD). Ela ocorre para conseguir prestar o serviço: hospedar o site, guardar a conta,
            avisar a profissional de uma reserva e, se você ligar, enviar o lembrete pela API
            oficial. A proteção usada hoje são os
            contratos desses fornecedores. Este texto não aponta uma cláusula-padrão específica da
            ANPD para cada um, porque isso depende do contrato vigente de cada fornecedor.
          </p>
          <p>
            Se uma autoridade pedir dados, entregamos o mínimo que a ordem exigir. O que estiver
            cifrado com a frase-senha não pode ser aberto por nós para cumprir o pedido.
          </p>
        </section>

        <section className="space-y-3" id="cookies">
          <h2 className="scroll-mt-6 pt-2 font-sans font-bold tracking-tight text-2xl">Cookies e armazenamento no navegador</h2>
          <p>
            Usamos cookies estritamente necessários para manter você autenticada. A sessão do login
            fica em cookie para o site reconhecer a conta e renovar o acesso. Sem esse cookie, é
            preciso entrar de novo. Não usamos cookie de anúncio, de rede social ou de medição de
            audiência. Não há painel de “aceitar cookies” porque não há cookie opcional para ligar
            ou desligar.
          </p>
          <p>
            A frase-senha e a chave do cofre não são gravadas em cookie nem em localStorage. Não
            usamos o armazenamento local do navegador para guardar ficha ou foto em claro.
          </p>
        </section>

        <section className="space-y-3" id="retencao">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Por quanto tempo guardamos</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Enquanto a conta existir, guardamos os dados da conta, a agenda, os recebimentos, o
              financeiro, as fichas cifradas, as fotos cifradas e o rastro dos lembretes.
            </li>
            <li>
              O fim do teste de 14 dias não apaga nada. A conta passa para o plano Grátis. O que já
              foi salvo continua lá. O que passar do limite do Grátis fica só para leitura.
            </li>
            <li>
              O autocadastro fica em texto por no máximo 14 dias, ou até a profissional guardar no
              cofre ou descartar. Guardar cifra no aparelho dela e apaga o texto. Descartar apaga
              sem cifrar. Excluir a conta apaga os pendentes junto.
            </li>
            <li>
              Em Ajustes, a exclusão da conta apaga o login, o perfil, a agenda, os recebimentos, o
              financeiro, as fichas cifradas, os cadastros pendentes e as fotos do armazenamento. A
              confirmação pede a palavra EXCLUIR. Não mantemos um arquivo próprio depois disso.
            </li>
            <li>
              Cópias de segurança do provedor de infraestrutura, se existirem, seguem o prazo desse
              provedor. Não usamos essas cópias para reabrir uma conta que você apagou.
            </li>
            <li>
              Hoje o Sigila não emite nota fiscal, porque a cobrança automática não está ligada. Se
              passar a haver pagamento, documentos fiscais serão guardados pelo prazo que a lei
              exigir, em geral cinco anos, mesmo depois de um pedido de exclusão, e só nessa medida
              (art. 16, I, da LGPD).
            </li>
          </ul>
          <p>
            Como não lemos o conteúdo cifrado, a exclusão apaga o bloco cifrado. Ela não produz uma
            cópia legível no caminho. Baixe o que quiser conservar antes de apagar a conta, com o
            cofre aberto.
          </p>
        </section>

        <section className="space-y-3" id="direitos">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Seus direitos</h2>
          <p>O art. 18 da LGPD garante à pessoa titular, entre outros, o direito de:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>confirmar se tratamos dados dela e acessar esses dados;</li>
            <li>corrigir dados incompletos, inexatos ou desatualizados;</li>
            <li>pedir anonimização, bloqueio ou eliminação do que for desnecessário, excessivo ou tratado fora da lei;</li>
            <li>pedir a portabilidade a outro fornecedor, observados os segredos comercial e industrial;</li>
            <li>eliminar dados tratados com base no consentimento, salvo as hipóteses do art. 16;</li>
            <li>saber com quais entidades públicas ou privadas compartilhamos dados;</li>
            <li>saber que pode não consentir e quais são as consequências;</li>
            <li>revogar o consentimento.</li>
          </ul>
          <p>
            Para a sua conta, dá para fazer boa parte disso no próprio aplicativo. Em Ajustes você
            corrige os dados do estúdio, baixa uma cópia em JSON (cifrada, ou legível se o cofre
            estiver aberto) e apaga a conta. A cópia em JSON é o meio de acesso e de portabilidade
            que o Sigila oferece hoje. Não enviamos o arquivo direto para o sistema de outra
            empresa.
          </p>
          <p>
            O que estiver dentro da cifra só você abre. Sem a frase-senha, conseguimos apagar o
            bloco ou entregar o texto ainda cifrado. Não conseguimos corrigir nem mostrar o conteúdo.
          </p>
          <p>
            Também dá para pedir por e-mail, em{" "}
            <a className="underline" href={`mailto:${CONTROLLER.email}`}>
              {CONTROLLER.email}
            </a>
            . Respondemos em até 15 dias, contados do recebimento do pedido. Podemos pedir que a
            mensagem saia do e-mail da conta, para não entregar dados à pessoa errada.
          </p>
          <p>
            Se a cliente do estúdio quiser exercer um direito sobre a ficha, o caminho é falar com a
            profissional, que é a controladora. O nome dela está cifrado: o Sigila não consegue
            procurar uma pessoa pelo nome dentro das fichas. Se a cliente escrever para o nosso
            e-mail, encaminhamos o pedido à profissional da conta correspondente, quando der para
            identificar a conta sem abrir a cifra. A cliente também pode apresentar petição à ANPD.
          </p>
          <p>
            Recusar o tratamento dos dados de conta impede de criar ou manter o acesso, porque sem
            e-mail e senha não há como entrar. Recusar dado opcional, como o telefone do estúdio, não
            impede o cadastro.
          </p>
        </section>

        <section className="space-y-3" id="incidentes">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Incidentes de segurança</h2>
          <p>
            Protegemos a conta com a cifra descrita acima, com sessão de login separada da
            frase-senha, com regra no banco para que cada conta acesse só as próprias linhas, com
            armazenamento privado das fotos e com HTTPS na entrega do site. Não declaramos
            certificação de segurança de terceiro nesta página.
          </p>
          <p>
            Se ocorrer incidente de segurança que possa acarretar risco ou dano relevante aos
            titulares, o controlador comunica a ANPD e as pessoas afetadas. O prazo da Resolução
            CD/ANPD nº 15/2024 é de 3 dias úteis, contados do conhecimento do incidente, enquanto
            essa regra estiver em vigor (art. 48 da LGPD).
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Se o incidente atingir dados da conta, o controlador é {CONTROLLER.name}. O aviso sai
              pelo e-mail da conta e, quando couber, por {CONTROLLER.email}.
            </li>
            <li>
              Se o incidente atingir dados de clientes, a controladora é a profissional. O Sigila,
              como operador, avisa a profissional para que ela comunique as clientes e a ANPD. Se a
              falha for da plataforma, também comunicamos a ANPD na parte que nos couber.
            </li>
          </ul>
        </section>

        <section className="space-y-3" id="menores">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Crianças e adolescentes</h2>
          <p>
            O Sigila não é destinado a menores de 18 anos. Não criamos conta de propósito para
            criança ou adolescente, e o cadastro não pede data de nascimento da profissional. Se
            soubermos que uma conta pertence a menor de 18 anos, podemos encerrá-la a pedido do
            responsável.
          </p>
          <p>
            O tratamento de dados de criança e de adolescente tem regra própria (art. 14). Se você
            registrar dados de cliente menor de idade, a responsabilidade por obter o consentimento
            específico exigido pela lei, inclusive dos pais ou responsáveis quando for o caso, é
            sua.
          </p>
        </section>

        <section className="space-y-3" id="mudancas">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Mudanças desta política</h2>
          <p>
            Quando o texto mudar, atualizamos a data no topo e a versão {TERMS_VERSION}. A versão
            que você aceitou no cadastro continua registrada na conta. Mudança relevante será
            comunicada pelo e-mail da conta. O aplicativo ainda não compara sozinho a versão antiga
            com a nova para bloquear o uso.
          </p>
          <p>
            Se uma mudança exigir novo consentimento, em especial para finalidade nova ou para dado
            sensível, pedimos esse consentimento antes de usar o dado para a finalidade nova. Seguir
            usando o Sigila depois do aviso vale como ciência da mudança que não dependa de novo
            consentimento.
          </p>
        </section>

        <section className="space-y-3" id="contato">
          <h2 className="pt-2 font-sans font-bold tracking-tight text-2xl">Contato</h2>
          <p>
            Controlador: {CONTROLLER.name}, pessoa física, CPF {CONTROLLER.cpf}.
            <br />
            E-mail de contato e do encarregado:{" "}
            <a className="underline" href={`mailto:${CONTROLLER.email}`}>
              {CONTROLLER.email}
            </a>
            .
            <br />
            Site:{" "}
            <a className="underline" href={CONTROLLER.site}>
              {CONTROLLER.site}
            </a>
            .
            <br />
            Vigência: {LEGAL_UPDATED_LABEL}. Versão {TERMS_VERSION}.
          </p>
          <p>
            Você também pode peticionar à ANPD. O uso do serviço, os planos e o foro estão nos{" "}
            <Link className="underline" href="/termos">
              Termos de Uso
            </Link>
            .
          </p>
          <p>
            Este texto descreve o tratamento feito pelo Sigila. Ele não é parecer jurídico sobre o
            caso concreto de cada profissão.
          </p>
        </section>
      </article>
    </SiteFrame>
  );
}
