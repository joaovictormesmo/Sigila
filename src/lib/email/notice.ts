import { clientGivenName } from "@/lib/booking/given-name";
import { APP_TIME_ZONE } from "@/lib/constants";

export type BookingNoticeKind = "criada" | "cancelada" | "remarcada";

export type BookingNoticeInput = {
  kind: BookingNoticeKind;
  givenName: string | null;
  services: string[];
  whenLabel: string;
  previousWhenLabel?: string | null;
  agendaUrl: string;
};

export type BookingNotice = {
  subject: string;
  html: string;
  text: string;
};

const FALLBACK_NAME = "Uma cliente";

export function safeTimeZone(timeZone: string | null | undefined): string {
  const value = timeZone?.trim() || APP_TIME_ZONE;
  try {
    Intl.DateTimeFormat("en-US", { timeZone: value }).format(0);
    return value;
  } catch {
    return APP_TIME_ZONE;
  }
}

/** "sexta, 05/12 às 14:00" no fuso pedido. Padrão: America/Sao_Paulo. */
export function formatNoticeWhen(iso: string, timeZone: string = APP_TIME_ZONE): string {
  const date = new Date(iso);
  const zone = safeTimeZone(timeZone);
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: zone,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  const hour = read("hour") === "24" ? "00" : read("hour");
  const weekday = read("weekday").replace(/-feira$/i, "").toLowerCase();
  return `${weekday}, ${read("day")}/${read("month")} às ${hour}:${read("minute")}`;
}

export function summarizeServices(services: string[]): string {
  const names = services.map((item) => item.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (names.length === 0) return "um atendimento";
  if (names.length === 1) return names[0] ?? "um atendimento";
  if (names.length === 2) return `${names[0]} e ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

function headline(kind: BookingNoticeKind): string {
  if (kind === "cancelada") return "Reserva cancelada";
  if (kind === "remarcada") return "Reserva remarcada";
  return "Nova reserva";
}

function sentence(kind: BookingNoticeKind, name: string, services: string, when: string): string {
  if (kind === "cancelada") return `${name} cancelou ${services} de ${when}.`;
  if (kind === "remarcada") return `${name} remarcou ${services} para ${when}.`;
  return `${name} agendou ${services} para ${when}.`;
}

export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function buildBookingNotice(input: BookingNoticeInput): BookingNotice {
  const given = clientGivenName(input.givenName);
  const name = given ?? FALLBACK_NAME;
  const services = summarizeServices(input.services);
  const when = oneLine(input.whenLabel);
  const line = sentence(input.kind, name, services, when);
  const title = headline(input.kind);
  const previous =
    input.kind === "remarcada" && input.previousWhenLabel
      ? `O horário anterior era ${oneLine(input.previousWhenLabel)}.`
      : "";
  const agenda = safeHttpUrl(input.agendaUrl);
  const who = given ? `${given} · ` : "";
  const subject = oneLine(`${title}: ${who}${services}`).slice(0, 140);
  const text = [
    title,
    "",
    line,
    previous,
    agenda ? `Ver na agenda: ${agenda}` : "",
    "",
    "Este aviso usa só o primeiro nome. O telefone e o restante do contato continuam cifrados.",
  ]
    .filter((part) => part !== "")
    .join("\n");

  const htmlName = escapeHtml(name);
  const htmlServices = escapeHtml(services);
  const htmlWhen = escapeHtml(when);
  const htmlLine = sentence(input.kind, `<strong>${htmlName}</strong>`, `<strong>${htmlServices}</strong>`, `<strong>${htmlWhen}</strong>`);
  const htmlPrevious = previous
    ? `<p style="margin:12px 0 0;font-size:15px;line-height:1.5;color:#5E5146;">${escapeHtml(previous)}</p>`
    : "";
  const button = agenda
    ? `<p style="margin:28px 0 0;">
            <a href="${escapeHtml(agenda)}" style="display:inline-block;background:#A85F3B;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px;">Ver na agenda</a>
          </p>
          <p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:#5E5146;">Se o botão não abrir: ${escapeHtml(agenda)}</p>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;background:#EAE3D9;color:#2A221C;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(line)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EAE3D9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#F6F1EA;border-radius:24px;">
          <tr>
            <td style="padding:32px 28px;">
              <p style="margin:0;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#A85F3B;">Sigila</p>
              <h1 style="margin:12px 0 0;font-size:28px;line-height:1.2;font-weight:700;color:#2A221C;">${escapeHtml(title)}</h1>
              <p style="margin:16px 0 0;font-size:16px;line-height:1.5;color:#2A221C;">${htmlLine}</p>
              ${htmlPrevious}
              ${button}
            </td>
          </tr>
        </table>
        <p style="max-width:480px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#2A221C;">Este aviso usa só o primeiro nome. O telefone e o restante do contato continuam cifrados.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}
