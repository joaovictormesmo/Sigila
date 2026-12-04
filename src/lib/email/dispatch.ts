import type { SupabaseClient } from "@supabase/supabase-js";
import { clientGivenName } from "@/lib/booking/given-name";
import { manageTokenHash } from "@/lib/booking/token";
import { resolveNoticeRecipient } from "@/lib/email/address";
import { buildBookingNotice, formatNoticeWhen } from "@/lib/email/notice";
import { readResendEnv, sendBookingNotice } from "@/lib/email/send";
import { siteUrl } from "@/lib/site";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export type NoticeKind = "criada" | "cancelada" | "remarcada";

type AppointmentNotice = {
  id: string;
  professionalId: string;
  startsAt: string;
  givenName: string | null;
  timezone: string;
  notify: boolean;
  notificationEmail: string | null;
  services: string[];
  slug: string;
};

function agendaUrl(): string {
  return `${siteUrl()}/agenda`;
}

function sameInstant(left: string, right: string): boolean {
  const a = Date.parse(left);
  const b = Date.parse(right);
  if (Number.isNaN(a) || Number.isNaN(b)) return left === right;
  return a === b;
}

function slotKey(kind: NoticeKind, startsAt: string): string {
  if (kind !== "remarcada") return "";
  const time = Date.parse(startsAt);
  if (Number.isNaN(time)) return startsAt.slice(0, 80);
  return new Date(time).toISOString();
}

async function accountEmailOf(admin: SupabaseClient, professionalId: string): Promise<string | null> {
  const { data, error } = await admin.auth.admin.getUserById(professionalId);
  if (error || !data.user?.email) return null;
  return data.user.email;
}

async function claimNotice(
  admin: SupabaseClient,
  appointmentId: string,
  kind: NoticeKind,
  key: string,
): Promise<"ok" | "duplicate"> {
  const { error } = await admin.from("booking_email_notices").insert({
    appointment_id: appointmentId,
    kind,
    slot_key: key,
  });
  if (!error) return "ok";
  if (error.code === "23505") return "duplicate";
  console.error("[sigila] não foi possível registrar o aviso");
  return "ok";
}

async function loadNotice(
  admin: SupabaseClient,
  input: { appointmentId?: string; token?: string },
): Promise<AppointmentNotice | null> {
  let appointmentId = input.appointmentId ?? "";
  if (!appointmentId && input.token) {
    const found = await admin
      .from("appointments")
      .select("id")
      .eq("manage_token_hash", manageTokenHash(input.token))
      .maybeSingle();
    if (found.error || !found.data?.id) {
      console.info("[sigila] aviso de reserva não enviado: reserva não encontrada");
      return null;
    }
    appointmentId = String(found.data.id);
  }
  if (!appointmentId) return null;

  const appt = await admin
    .from("appointments")
    .select("id, professional_id, starts_at, client_given_name, service_id")
    .eq("id", appointmentId)
    .maybeSingle();
  if (appt.error || !appt.data) {
    console.info("[sigila] aviso de reserva não enviado: leitura da reserva falhou");
    return null;
  }

  const professionalId = String(appt.data.professional_id);
  const profile = await admin
    .from("profiles")
    .select("slug, notify_booking_email, notification_email, timezone")
    .eq("id", professionalId)
    .maybeSingle();
  if (profile.error || !profile.data) {
    console.info("[sigila] aviso de reserva não enviado: leitura do estúdio falhou");
    return null;
  }

  const items = await admin
    .from("appointment_items")
    .select("name, sort_order")
    .eq("appointment_id", appointmentId)
    .order("sort_order");
  let services: string[] = [];
  if (!items.error && Array.isArray(items.data)) {
    services = items.data.map((item) => (typeof item.name === "string" ? item.name : "")).filter(Boolean);
  }
  if (services.length === 0 && appt.data.service_id) {
    const service = await admin.from("services").select("name").eq("id", String(appt.data.service_id)).maybeSingle();
    if (!service.error && typeof service.data?.name === "string") services = [service.data.name];
  }

  return {
    id: String(appt.data.id),
    professionalId,
    startsAt: String(appt.data.starts_at),
    givenName: typeof appt.data.client_given_name === "string" ? appt.data.client_given_name : null,
    timezone: typeof profile.data.timezone === "string" ? profile.data.timezone : "America/Sao_Paulo",
    notify: profile.data.notify_booking_email !== false,
    notificationEmail: typeof profile.data.notification_email === "string" ? profile.data.notification_email : null,
    services,
    slug: typeof profile.data.slug === "string" ? profile.data.slug : "",
  };
}

/**
 * Manda o aviso depois que a reserva já foi gravada.
 * Falha de e-mail não desfaz o horário. O destinatário sai do perfil e do auth, nunca do pedido.
 */
export async function notifyBookingChange(input: {
  kind: NoticeKind;
  appointmentId?: string;
  slug?: string;
  token?: string;
  startsAt?: string;
  previousStartsAt?: string | null;
  requestedGivenName?: string | null;
}): Promise<"sent" | "skipped" | "failed" | "duplicate"> {
  if (!readResendEnv()) {
    console.info("[sigila] aviso de reserva não enviado: RESEND_API_KEY ausente");
    return "skipped";
  }
  const admin = createSupabaseAdmin();
  if (!admin) {
    console.info("[sigila] aviso de reserva não enviado: SUPABASE_SERVICE_ROLE_KEY ausente");
    return "skipped";
  }

  const row = await loadNotice(admin, input);
  if (!row) return "skipped";
  if (input.slug && row.slug !== input.slug) {
    console.info("[sigila] aviso de reserva não enviado: estúdio diferente");
    return "skipped";
  }
  if (!row.notify) return "skipped";

  const whenIso = input.kind === "remarcada" && input.startsAt ? input.startsAt : row.startsAt;
  if (input.kind === "remarcada" && input.previousStartsAt && sameInstant(input.previousStartsAt, whenIso)) {
    return "skipped";
  }

  const to = resolveNoticeRecipient({
    notify: true,
    notificationEmail: row.notificationEmail,
    accountEmail: await accountEmailOf(admin, row.professionalId),
  });
  if (!to) {
    console.info("[sigila] aviso de reserva não enviado: sem destinatário");
    return "skipped";
  }

  const claimed = await claimNotice(admin, row.id, input.kind, slotKey(input.kind, whenIso));
  if (claimed === "duplicate") return "duplicate";

  const notice = buildBookingNotice({
    kind: input.kind,
    givenName: clientGivenName(row.givenName) ?? clientGivenName(input.requestedGivenName),
    services: row.services,
    whenLabel: formatNoticeWhen(whenIso, row.timezone),
    previousWhenLabel:
      input.kind === "remarcada" && input.previousStartsAt
        ? formatNoticeWhen(input.previousStartsAt, row.timezone)
        : null,
    agendaUrl: agendaUrl(),
  });

  return sendBookingNotice({
    to,
    subject: notice.subject,
    html: notice.html,
    text: notice.text,
  });
}

/** Horário atual, antes de remarcar, para o texto "antes era…". */
export async function readManagedStartsAt(slug: string, token: string): Promise<string | null> {
  const admin = createSupabaseAdmin();
  if (!admin) return null;
  const found = await admin
    .from("appointments")
    .select("professional_id, starts_at")
    .eq("manage_token_hash", manageTokenHash(token))
    .maybeSingle();
  if (found.error || !found.data) return null;
  const profile = await admin.from("profiles").select("slug").eq("id", String(found.data.professional_id)).maybeSingle();
  if (profile.error || profile.data?.slug !== slug) return null;
  return typeof found.data.starts_at === "string" ? found.data.starts_at : null;
}
