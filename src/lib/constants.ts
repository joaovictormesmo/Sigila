/**
 * Versão gravada na conta no cadastro. Mude quando reescrever a política ou os termos,
 * e atualize LEGAL_UPDATED_LABEL na mesma alteração.
 */
export const TERMS_VERSION = "2026-12-01";

/** Data de vigência mostrada nas páginas legais. */
export const LEGAL_UPDATED_LABEL = "1º de dezembro de 2026";

/** Controlador dos dados da conta. Os textos jurídicos usam estes valores. */
export const CONTROLLER = {
  name: "João Victor Martins",
  cpf: "361.403.698-78",
  email: "suporte.sigilaapp@gmail.com",
  forum: "Comarca de Jacareí - SP",
  site: "https://sigila.vercel.app",
} as const;

export const APP_TIME_ZONE = "America/Sao_Paulo";

export const PROFESSIONS = [
  { value: "estetica", label: "Estética e beleza" },
  { value: "manicure", label: "Manicure e nail designer" },
  { value: "personal", label: "Personal trainer" },
  { value: "terapeuta", label: "Terapeuta" },
  { value: "outro", label: "Outra profissão" },
] as const;

export type ProfessionValue = (typeof PROFESSIONS)[number]["value"];

export const EXPENSE_CATEGORIES = [
  "Moradia",
  "Alimentação",
  "Transporte",
  "Saúde",
  "Lazer",
  "Educação",
  "Outros",
] as const;

export const APPOINTMENT_STATUS = {
  agendado: "Agendado",
  concluido: "Concluído",
  cancelado: "Cancelado",
  faltou: "Faltou",
} as const;

export type AppointmentStatus = keyof typeof APPOINTMENT_STATUS;

export const PAYMENT_METHODS = {
  pix: "Pix",
  cartao: "Cartão",
  dinheiro: "Dinheiro",
  fiado: "Fiado",
} as const;

export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export type PaymentStatus = "pendente" | "pago" | "cancelado";

export function professionLabel(value: string | null | undefined): string {
  return PROFESSIONS.find((item) => item.value === value)?.label ?? "Profissional";
}
