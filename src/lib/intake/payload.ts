import { asAnamnesis, type Anamnesis } from "@/lib/anamnesis";

/**
 * O que a cliente envia no link público, antes de existir cifra.
 * O servidor repete estas regras no SQL. Aqui a tela falha cedo, em português.
 */

export type IntakeInput = {
  name: string;
  phone: string;
  notes: string;
  anamnesis: Anamnesis;
  lgpd: boolean;
};

export type SanitizedIntake = {
  name: string;
  phone: string;
  notes: string;
  anamnesis: Anamnesis;
  lgpd: true;
};

export type IntakeResult = { ok: true; value: SanitizedIntake } | { ok: false; error: string };

const NAME_MAX = 80;
const PHONE_MAX = 40;
const NOTES_MAX = 2000;

export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function sanitizeIntake(input: IntakeInput): IntakeResult {
  const name = input.name.trim().slice(0, NAME_MAX);
  const phone = input.phone.trim().slice(0, PHONE_MAX);
  const notes = input.notes.trim().slice(0, NOTES_MAX);
  const digits = phoneDigits(phone);

  if (name.length < 2) return { ok: false, error: "Diga o nome, com pelo menos 2 letras." };
  if (digits.length < 8 || digits.length > 15) {
    return { ok: false, error: "Confira o WhatsApp. Precisa do DDD e do número." };
  }
  if (!input.lgpd) {
    return { ok: false, error: "Marque o aviso de privacidade para enviar." };
  }
  if (!input.anamnesis.consentimento) {
    return { ok: false, error: "Marque a ciência do atendimento para enviar." };
  }

  const anamnesis = asAnamnesis({ ...input.anamnesis, consentimento: true });
  return {
    ok: true,
    value: { name, phone, notes, anamnesis, lgpd: true },
  };
}
