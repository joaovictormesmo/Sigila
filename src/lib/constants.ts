/** Versão dos textos jurídicos. Mude quando reescrever a política. */
export const TERMS_VERSION = "rascunho-2026-11";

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
