# Sigila

Agenda, fichas e financeiro para quem trabalha sozinha — manicure, estética, personal trainer, terapeuta. Os textos da interface estão em português, os valores em real (centavos, sem float) e as datas no fuso de Brasília (`America/Sao_Paulo`).

A ideia do nome é o sigilo: anamnese, telefone da cliente e fotos são cifrados **no navegador** antes de ir para o banco. O Supabase guarda só o texto cifrado.

## O que esta versão faz

- Conta com e-mail e senha (Supabase Auth) e um começo em dois passos: estúdio + cofre.
- Catálogo de serviços com duração, preço e custo de material.
- Agenda do dia, com criar, editar, concluir e cancelar.
- Link público `/b/seu-estudio` para a cliente escolher serviço e horário livre. O contato é cifrado com a chave pública do estúdio. O primeiro nome segue em texto só para o aviso por e-mail.
- Fichas com histórico, anamnese semi-pronta (sem e-mail) e fotos. A foto sobe já cifrada.
- Link público `/c/seu-estudio` para a cliente preencher a ficha. O texto fica pendente, visível só para a profissional, até ela cifrar no cofre e apagar a cópia.
- Recebimentos: Pix, cartão, dinheiro ou fiado, e a lista de quem deve.
- Painel do negócio: receita do mês, material, lucro por serviço, contas a receber.
- Financeiro pessoal: pró-labore, contas da casa e uma meta simples do mês.
- Lembrete de WhatsApp: API oficial da Meta se você configurar o token; senão, um link `wa.me`.
- LGPD no básico: política e termos publicados, checkbox no cadastro, exportar dados e apagar a conta.
- Planos Grátis, Pro e Studio em `/planos`. Todo cadastro ganha 14 dias de Pro sem cartão. A prévia sem login fica em `/demo`.

## Planos e teste

Preços e a duração do teste ficam em `src/lib/plans/config.ts`.

- `TRIAL_DAYS` é quantos dias o Pro fica grátis.
- `PLANS.pro.monthlyCents` e `annualCents` são os preços em centavos.
- O Studio está marcado com `comingSoon: true` porque ainda não há várias profissionais na mesma conta.

Rode também a migração `supabase/migrations/20261130180000_subscriptions.sql`. O gatilho grava 14 dias. Se mudar `TRIAL_DAYS`, mude o `interval '14 days'` nesse arquivo para o mesmo número. O checkout de assinatura ainda não cobra: a função é `subscriptionCheckout()` em `src/lib/payments/gateway.ts`.

O autocadastro da cliente precisa de `supabase/migrations/20261201120000_pending_intakes.sql` no SQL Editor. Sem esse arquivo, o link `/c/seu-estudio` não grava. A frase-senha do cofre não entra nessa tabela: a profissional cifra no navegador e a linha em texto é apagada.

## O que ainda é stub

| Peça | Comportamento agora |
| --- | --- |
| Asaas e Mercado Pago | A interface `charge()` existe em `src/lib/payments/gateway.ts`. Ela **não** chama a API, mesmo com a chave no ambiente. Quem confirma o pagamento é você, na tela de recebimentos. |
| WhatsApp Cloud API | Sem `WHATSAPP_TOKEN` e `WHATSAPP_PHONE_NUMBER_ID`, nada é enviado. O app devolve um link para você mandar a mensagem. |
| Textos jurídicos | `/privacidade` e `/termos` descrevem o aplicativo como ele funciona hoje. Ainda vale uma revisão de advogado: isto não é parecer. |
| Dados de exemplo | O botão **Carregar exemplo** no painel grava linhas fictícias marcadas com `is_example`. O arquivo `supabase/seed.example.sql` explica por que a ficha **não** entra em SQL puro: senão o nome ficaria legível no banco. |

## O que você precisa ter

- Node.js 20.9 ou mais novo (`node -v`)
- Uma conta grátis em [supabase.com](https://supabase.com)
- Este repositório na sua máquina

A `service_role` não entra no navegador. No servidor, `SUPABASE_SERVICE_ROLE_KEY` faz duas coisas: o aviso de reserva lê o e-mail da conta, e Apagar conta em Ajustes remove o login. Sem essa chave, o agendamento continua e o e-mail não sai; o botão de exclusão avisa que a configuração está incompleta. Sem `RESEND_API_KEY`, a reserva também continua e o e-mail não sai.

## Passo a passo para rodar

### 1. Instalar as dependências

Na pasta do projeto:

```bash
npm install
```

### 2. Criar o projeto no Supabase

1. Entre em [supabase.com/dashboard](https://supabase.com/dashboard) e clique em **New project**.
2. Escolha um nome, uma senha do banco (guarde a senha) e a região. Pode ser São Paulo se aparecer.
3. Espere o projeto ficar verde. A primeira vez demora um pouco.

### 3. Colar o SQL

1. No menu do projeto, abra **SQL Editor** → **New query**.
2. Abra o arquivo `supabase/migrations/20261130120000_init.sql` deste repositório, copie **tudo** e cole no editor.
3. Clique em **Run**. Tem que terminar sem erro vermelho.
4. Confira em **Table Editor** se existe a tabela `profiles`.
5. Confira em **Storage** se existe o bucket `fichas` (privado).

Rode esse arquivo uma vez só. Se rodar de novo, o Postgres reclama que a tabela já existe. Isso é esperado.

O que o SQL faz, em poucas linhas:

- cria as tabelas;
- liga o **RLS** em todas elas, para cada pessoa só ver as próprias linhas;
- cria o gatilho que faz a linha em `profiles` quando alguém se cadastra;
- cria as funções do link público (elas não devolvem ficha);
- cria a função `delete_my_account`.

Essa função do arquivo inicial faz `DELETE` em `auth.users`. No Supabase hospedado isso falha: o papel que roda o SQL não apaga o login. O botão usa a service role no servidor. Rode também `supabase/migrations/20261204120000_booking_notices.sql` (aviso de reserva) e `supabase/migrations/20261205120000_account_deletion.sql` (fotos na exclusão da conta). Os dois arquivos são idempotentes.

### 4. Liberar o login por e-mail enquanto você testa

1. **Authentication** → **Sign In / Providers** → **Email**.
2. Para testar sem ficar preso na caixa de entrada, desligue **Confirm email**. Em produção, ligue de novo.
3. Em **Authentication** → **URL Configuration**:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/**`

### 5. Preencher o `.env.local`

```bash
cp .env.example .env.local
```

No Supabase, abra **Project Settings** → **API** e copie:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon public** (a chave pública) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

A chave anon é feita para ficar no navegador. A trava de verdade é o RLS. A `service_role` fica só em `SUPABASE_SERVICE_ROLE_KEY`, no `.env.local` e na Vercel, sem o prefixo `NEXT_PUBLIC_`.

O arquivo `.env.local` não entra no git.

### 6. Subir o site

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

### 7. Criar a sua conta de teste

1. **Criar conta**. Marque o checkbox da política e dos termos.
2. No passo do estúdio, escolha o nome e o link (`/b/seu-nome`).
3. Crie a **frase-senha do cofre**. Ela não é a senha de login. Leia o aviso: se perder a frase, as fichas não voltam.
4. No painel, **Abrir cofre** se a página pedir a frase de novo (atualizar a página sempre pede).
5. Opcional: **Carregar exemplo** para ver uma cliente fictícia, serviços e um fiado. Dá para apagar depois.

## Testes e build

```bash
npm test
npm run lint
npm run build
```

Os testes cobrem o cofre (cifra, frase errada, arquivo adulterado), as contas do mês (receita, material, fiado, pró-labore, meta) e o formato do link do WhatsApp.

## Como o cofre funciona

Vale a pena ler `src/lib/crypto/vault.ts`. O resumo:

1. A frase-senha passa por PBKDF2 (210 mil voltas, SHA-256) e vira uma chave AES. Isso acontece no navegador.
2. O navegador também cria um par de chaves RSA. A chave pública fica no banco para a página de agendamento cifrar o contato da cliente. A chave privada é cifrada com o AES e só então é salva.
3. Ficha e foto usam AES-GCM, com um IV novo a cada gravação. Se alguém alterar um byte no banco, a abertura falha.
4. A chave fica só na memória da aba. Não vai para `localStorage` e não vai no formulário de login.

**Tradeoff, sem jeito bonito de esconder:** sem a frase-senha não existe “esqueci minha senha” para as fichas. A senha de e-mail só entra na conta. Quem perder a frase perde o texto da anamnese e as fotos. Exporte a cópia legível em **Ajustes** enquanto ainda lembra da frase, se quiser uma reserva.

Enquanto o cofre está aberto, um script malicioso na página (XSS) poderia usar a chave. Por isso o app não carrega widget de terceiro no meio da ficha.

## Deploy na Vercel

1. Suba o repositório para o GitHub (se ainda não estiver).
2. Em [vercel.com/new](https://vercel.com/new), importe o projeto. Framework: Next.js. Não precisa mudar o comando de build.
3. Em **Settings → Environment Variables**, copie as variáveis do `.env.local`, inclusive `SUPABASE_SERVICE_ROLE_KEY` (secret, só no servidor). Sem essa chave, o aviso de reserva não sai e **Apagar conta** em Ajustes não remove o login. `RESEND_API_KEY` é o envio do aviso; sem ela a reserva continua.
4. Troque `NEXT_PUBLIC_APP_URL` para a URL da Vercel, por exemplo `https://sigila.vercel.app`.
5. No Supabase, em **Authentication → URL Configuration**, coloque essa URL como Site URL e nos Redirect URLs.
6. No SQL Editor, rode `supabase/migrations/20261204120000_booking_notices.sql` e `supabase/migrations/20261205120000_account_deletion.sql`. Os dois são idempotentes. Sem o primeiro, o aviso de reserva não grava. Sem o segundo, uma foto antiga no Storage pode impedir a exclusão do login.
7. Faça o deploy. O `npm run build` deste repositório já passa sem as chaves; o site só fala com o Supabase quando elas existem.

## Mapa do código

```text
src/app/                  páginas (textos em pt-BR)
src/components/           telas e o cofre na memória
src/lib/crypto/           PBKDF2, AES-GCM e o envelope híbrido
src/lib/finance/calc.ts   receita, material, fiado, pró-labore, meta
src/lib/payments/         gateway manual + encaixe Asaas/Mercado Pago
src/lib/whatsapp/         Cloud API e o link wa.me
src/proxy.ts              renova a sessão (no Next 16 o middleware se chama proxy)
supabase/migrations/      SQL com RLS — rode no Supabase
tests/                    vitest
```

Dinheiro é sempre `*_cents`. R$ 10,50 é o número `1050`.

## Próximos passos

1. Pedir a um advogado que revise a política e os termos já publicados (região do banco, foro e base do art. 11).
2. Ligar a confirmação de e-mail e um fluxo de “esqueci a senha de login” (isso não recupera o cofre).
3. Implementar `charge()` do Asaas ou do Mercado Pago de verdade, mantendo o mesmo formato de resultado.
4. Fila de lembretes com limite por dia quando a Cloud API estiver ligada. Hoje o telefone só atravessa o servidor nesse momento, e não é gravado.
5. Horários bloqueados (almoço, folga) além do expediente.
6. Pagamento parcial. Hoje existe um recebimento por atendimento.
7. Subir o número de voltas do PBKDF2 se o celular aguentar a espera (`DEFAULT_KDF_ITERATIONS`).
