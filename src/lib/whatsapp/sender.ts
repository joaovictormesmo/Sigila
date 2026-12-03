/**
 * Lembretes de WhatsApp.
 *
 * O caminho oficial é a WhatsApp Cloud API da Meta (token + phone number id).
 * Sem essas variáveis, não fingimos que enviamos: devolvemos um link wa.me
 * para a profissional abrir a conversa e mandar ela mesma.
 *
 * Não usamos WhatsApp Web, QR code nem biblioteca não oficial.
 * O telefone não é gravado na tabela de lembretes. Ele só atravessa o
 * servidor se a Cloud API estiver configurada — aí a Meta precisa do número.
 */

export type ReminderRequest = {
  toPhone: string;
  body: string;
};

export type ReminderResult = {
  provider: "cloud_api" | "wa_me";
  status: "enviado" | "link_gerado" | "falhou";
  waLink: string;
  detail?: string;
};

export function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export function buildWaMeLink(phone: string, body: string): string {
  const digits = toWhatsAppDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`;
}

/** Abre o WhatsApp com a mensagem pronta, para a profissional escolher o contato. */
export function buildWaShareLink(body: string): string {
  return `https://wa.me/?text=${encodeURIComponent(body)}`;
}

export function buildIntakeInvite(input: { businessName: string; url: string }): string {
  const studio = input.businessName.trim() || "o estúdio";
  return `Oi! Aqui é ${studio}. Antes do horário, preenche sua ficha neste link: ${input.url}`;
}

export function buildReminderMessage(input: {
  clientName: string;
  businessName: string;
  serviceName: string;
  whenLabel: string;
}): string {
  const name = input.clientName.trim() || "olá";
  return `Olá, ${name}! Aqui é ${input.businessName}. Lembrete do seu horário de ${input.serviceName} em ${input.whenLabel}. Se precisar remarcar, responda esta mensagem.`;
}

export function buildBookingConfirmation(input: {
  businessName: string;
  clientName: string;
  whenLabel: string;
  lines: string[];
  totalLabel: string;
  durationLabel: string;
  policy: string;
  manageUrl: string;
  intakeUrl?: string;
}): string {
  const name = input.clientName.trim() || "olá";
  const studio = input.businessName.trim() || "o estúdio";
  const items = input.lines.map((line) => `• ${line}`).join("\n");
  const policy = input.policy.trim();
  return [
    `Oi! Aqui é ${name}. Quero confirmar um horário em ${studio}.`,
    "",
    items,
    input.whenLabel,
    `${input.durationLabel} · ${input.totalLabel}`,
    policy ? `\nPolítica de cancelamento: ${policy}` : "",
    input.intakeUrl ? `\nAntes do horário, preencha sua ficha: ${input.intakeUrl}` : "",
    "",
    `Para remarcar ou cancelar: ${input.manageUrl}`,
  ]
    .filter((part) => part !== "")
    .join("\n");
}

export function buildThankYouMessage(input: {
  clientName: string;
  businessName: string;
  serviceName: string;
  totalLabel: string;
  paymentLabel: string;
}): string {
  const name = input.clientName.trim() || "oi";
  const studio = input.businessName.trim() || "o estúdio";
  return `Oi, ${name}! Aqui é ${studio}. Obrigada por vir. ${input.serviceName}: ${input.totalLabel}, ${input.paymentLabel}. Qualquer coisa, é só chamar.`;
}

export function buildRetouchInvite(input: {
  clientName: string;
  businessName: string;
  serviceName: string;
  url: string;
}): string {
  const name = input.clientName.trim() || "oi";
  const studio = input.businessName.trim() || "o estúdio";
  return `Oi, ${name}! Aqui é ${studio}. Seu ${input.serviceName} já está na hora do retoque. Se quiser voltar, escolha um horário por aqui: ${input.url}`;
}

export function buildFichaRequest(input: { clientName: string; businessName: string; url: string }): string {
  const name = input.clientName.trim() || "olá";
  const studio = input.businessName.trim() || "o estúdio";
  return `Oi, ${name}! Aqui é ${studio}. Antes do horário, pode preencher sua ficha neste link? ${input.url}\nLeva um minuto e ajuda no atendimento.`;
}

export function buildCloudApiRequest(input: {
  phoneNumberId: string;
  token: string;
  toDigits: string;
  body: string;
  version: string;
}): { url: string; init: RequestInit } {
  return {
    url: `https://graph.facebook.com/${input.version}/${input.phoneNumberId}/messages`,
    init: {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: input.toDigits,
        type: "text",
        text: { preview_url: false, body: input.body },
      }),
    },
  };
}

export async function sendWhatsAppReminder(
  request: ReminderRequest,
  env: {
    token?: string;
    phoneNumberId?: string;
    graphVersion?: string;
  } = {
    token: process.env.WHATSAPP_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    graphVersion: process.env.WHATSAPP_GRAPH_VERSION,
  },
): Promise<ReminderResult> {
  const waLink = buildWaMeLink(request.toPhone, request.body);
  const token = env.token?.trim();
  const phoneNumberId = env.phoneNumberId?.trim();
  if (!token || !phoneNumberId) {
    return {
      provider: "wa_me",
      status: "link_gerado",
      waLink,
      detail: "Cloud API não configurada. Abra o link para enviar você mesma.",
    };
  }

  const version = env.graphVersion?.trim() || "v22.0";
  const payload = buildCloudApiRequest({
    phoneNumberId,
    token,
    toDigits: toWhatsAppDigits(request.toPhone),
    body: request.body,
    version,
  });

  try {
    const response = await fetch(payload.url, payload.init);
    if (!response.ok) {
      return {
        provider: "cloud_api",
        status: "falhou",
        waLink,
        detail: `A Cloud API respondeu HTTP ${response.status}. O link manual continua válido.`,
      };
    }
    return { provider: "cloud_api", status: "enviado", waLink };
  } catch {
    return {
      provider: "cloud_api",
      status: "falhou",
      waLink,
      detail: "Não consegui falar com a Cloud API. O link manual continua válido.",
    };
  }
}
