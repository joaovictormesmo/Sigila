import { Resend } from "resend";

export const DEFAULT_EMAIL_FROM = "Sigila <onboarding@resend.dev>";

export type OutboundEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type EmailTransport = (
  message: OutboundEmail & { from: string },
) => Promise<{ error: { message: string } | null }>;

export type ResendEnv = {
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
};

export function readResendEnv(env?: ResendEnv): { apiKey: string; from: string } | null {
  const source = env ?? {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
  };
  const apiKey = source.RESEND_API_KEY?.trim() ?? "";
  if (!apiKey) return null;
  const from = source.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM;
  return { apiKey, from };
}

export function resendTransport(apiKey: string): EmailTransport {
  const resend = new Resend(apiKey);
  return async (message) => {
    const result = await resend.emails.send(
      {
        from: message.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      },
      { signal: AbortSignal.timeout(8000) },
    );
    return { error: result.error ? { message: result.error.message } : null };
  };
}

/**
 * Sem RESEND_API_KEY o envio é ignorado. O agendamento não depende disto.
 * O destinatário vem do chamador, nunca de um campo do pedido público.
 */
export async function sendBookingNotice(
  message: OutboundEmail,
  options?: {
    env?: ResendEnv;
    transport?: EmailTransport;
  },
): Promise<"sent" | "skipped" | "failed"> {
  const config = readResendEnv(options?.env);
  if (!config) {
    console.info("[sigila] aviso de reserva não enviado: RESEND_API_KEY ausente");
    return "skipped";
  }
  const transport = options?.transport ?? resendTransport(config.apiKey);
  try {
    const result = await transport({ ...message, from: config.from });
    if (result.error) {
      console.error("[sigila] falha ao enviar aviso de reserva");
      return "failed";
    }
    return "sent";
  } catch (error) {
    console.error("[sigila] falha ao enviar aviso de reserva", error instanceof Error ? error.name : "erro");
    return "failed";
  }
}
