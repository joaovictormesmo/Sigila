/**
 * Janela de reserva e prazo em que a cliente remarca ou cancela sozinha.
 * Os números permitidos são os mesmos do check no banco.
 */

export const NOTICE_CHOICES = [
  { minutes: 120, label: "2 horas" },
  { minutes: 240, label: "4 horas" },
  { minutes: 720, label: "12 horas" },
  { minutes: 1440, label: "24 horas" },
] as const;

export const HORIZON_CHOICES = [15, 30, 60, 90] as const;
export const CHANGE_DEADLINE_CHOICES = [12, 24] as const;
export const BUFFER_CHOICES = [0, 10, 15, 20, 30] as const;

export const DEFAULT_NOTICE_MINUTES = 120;
export const DEFAULT_HORIZON_DAYS = 30;
export const DEFAULT_CHANGE_DEADLINE_HOURS = 24;

export const DEFAULT_CANCELLATION_POLICY =
  "Você pode remarcar ou cancelar pelo link até o prazo combinado antes do horário. Depois disso, fale comigo no WhatsApp. Falta sem aviso pode pedir um sinal na próxima marcação.";

export const DEFAULT_CLIENT_NOTES =
  "Chegue 10 minutos antes. Evite ácidos e outros procedimentos na região 48 horas antes. Se tiver alergia ou estiver grávida, me avise no WhatsApp.";

export type NoticeMinutes = (typeof NOTICE_CHOICES)[number]["minutes"];
export type HorizonDays = (typeof HORIZON_CHOICES)[number];
export type ChangeDeadlineHours = (typeof CHANGE_DEADLINE_CHOICES)[number];
export type BufferMinutes = (typeof BUFFER_CHOICES)[number];

export function coerceNotice(value: unknown): NoticeMinutes {
  const minutes = Number(value);
  const match = NOTICE_CHOICES.find((choice) => choice.minutes === minutes);
  return match ? match.minutes : DEFAULT_NOTICE_MINUTES;
}

export function coerceHorizon(value: unknown): HorizonDays {
  const days = Number(value);
  return HORIZON_CHOICES.includes(days as HorizonDays) ? (days as HorizonDays) : DEFAULT_HORIZON_DAYS;
}

export function coerceChangeDeadline(value: unknown): ChangeDeadlineHours {
  const hours = Number(value);
  return CHANGE_DEADLINE_CHOICES.includes(hours as ChangeDeadlineHours)
    ? (hours as ChangeDeadlineHours)
    : DEFAULT_CHANGE_DEADLINE_HOURS;
}

export function coerceBuffer(value: unknown): BufferMinutes {
  const minutes = Number(value);
  return BUFFER_CHOICES.includes(minutes as BufferMinutes) ? (minutes as BufferMinutes) : 0;
}

/** O instante ainda entra. Um minuto depois, não. */
export function canClientChange(startsAt: Date, now: Date, deadlineHours: number): boolean {
  if (!Number.isFinite(deadlineHours) || deadlineHours < 0) return false;
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(now.getTime())) return false;
  return now.getTime() <= startsAt.getTime() - deadlineHours * 3_600_000;
}

export function bookingWindow(now: Date, minNoticeMinutes: number, horizonDays: number): { earliest: Date; latest: Date } {
  return {
    earliest: new Date(now.getTime() + Math.max(0, minNoticeMinutes) * 60_000),
    latest: new Date(now.getTime() + Math.max(0, horizonDays) * 24 * 60 * 60_000),
  };
}

export function isInsideBookingWindow(start: Date, now: Date, minNoticeMinutes: number, horizonDays: number): boolean {
  const window = bookingWindow(now, minNoticeMinutes, horizonDays);
  const time = start.getTime();
  return time >= window.earliest.getTime() && time <= window.latest.getTime();
}
