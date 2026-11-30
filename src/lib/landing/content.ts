import { PLANS, TRIAL_DAYS, annualSavingsPercent } from "@/lib/plans/config";
import { formatBRL } from "@/lib/money";

export const SUPPORT_EMAIL = "suporte.sigilaapp@gmail.com";

export type FaqItem = { q: string; a: string };

export function landingFaq(): FaqItem[] {
  const pro = PLANS.pro;
  const savings = annualSavingsPercent(pro);
  return [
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
      a: "Só quem tem a senha do cofre neste aparelho. O servidor guarda o texto cifrado. Sem a senha, nem o sigila abre.",
    },
    {
      q: "O que acontece se eu trocar de celular?",
      a: "Você entra com o mesmo e-mail. A agenda e o caixa vêm junto. A senha do cofre você digita de novo neste aparelho. Ela não fica salva na conta.",
    },
    {
      q: "E se eu esquecer a senha do cofre?",
      a: "A senha de entrar dá para redefinir por e-mail. A senha do cofre, não. Sem ela, as fichas e as fotos não abrem — nem o suporte consegue. Enquanto você lembra, exporte uma cópia em Ajustes.",
    },
    {
      q: "Como pago o plano?",
      a: `O Pro custa ${formatBRL(pro.monthlyCents)} por mês, ou ${formatBRL(pro.annualPerMonthCents)} por mês no anual (${formatBRL(pro.annualCents)} no ano${savings ? `, ${savings}% a menos` : ""}). A cobrança ainda não está ligada. Entre na lista de espera que avisamos quando abrir.`,
    },
  ];
}

/**
 * Só preencha com número e frases de gente real.
 * null esconde a seção inteira — a página não inventa depoimento.
 */
export const SOCIAL_PROOF: {
  userCount: number;
  quotes: { name: string; role: string; text: string }[];
} | null = null;

export const HOW_IT_WORKS = [
  {
    title: "Crie a conta e a senha do cofre",
    text: "O e-mail abre o sigila. A outra senha, a do cofre, fica só no seu aparelho e tranca a ficha.",
  },
  {
    title: "Mande o link para a cliente marcar",
    text: "Ela escolhe o serviço e o horário. O nome dela chega cifrado. Você vê o dia sem planilha.",
  },
  {
    title: "Feche o caixa no fim do expediente",
    text: "Pix, cartão, dinheiro ou fiado. O que é do trabalho não se mistura com as contas da casa.",
  },
] as const;
