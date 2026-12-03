import { APP_TIME_ZONE } from "@/lib/constants";
import { addCalendarDays, todayInputValue, zonedWallTimeToUtc } from "@/lib/time";
import { workHoursForDate, type WorkHours } from "@/lib/work-hours";

export type BusyRange = { startsAt: string; endsAt: string };

/** Grade de 15 minutos. A duração do serviço não é o passo: senão um combo longo pula horários válidos. */
export const SLOT_STEP_MINUTES = 15;

function toMinutes(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function fromMinutes(total: number): string {
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Horários livres de um dia.
 *
 * A duração visível precisa caber no expediente. O respiro (buffer) alonga
 * só o intervalo ocupado: pode passar do fechamento e não aparece para a cliente.
 * `busy.endsAt` já deve incluir o respiro dos atendimentos marcados.
 * Um horário que só encosta no próximo não conta como conflito.
 */
export function freeSlots(options: {
  day: string;
  durationMinutes: number;
  bufferMinutes?: number;
  workHours: WorkHours;
  busy: BusyRange[];
  now?: Date;
  timeZone?: string;
  minNoticeMinutes?: number;
  horizonDays?: number;
  stepMinutes?: number;
}): string[] {
  const timeZone = options.timeZone ?? APP_TIME_ZONE;
  const duration = options.durationMinutes;
  const buffer = Math.max(0, options.bufferMinutes ?? 0);
  const step = options.stepMinutes ?? SLOT_STEP_MINUTES;
  if (duration <= 0 || step <= 0) return [];

  const now = options.now ?? new Date();
  const nowMs = now.getTime();
  const earliest = nowMs + Math.max(0, options.minNoticeMinutes ?? 0) * 60_000;
  const latest =
    options.horizonDays == null
      ? Number.POSITIVE_INFINITY
      : nowMs + Math.max(0, options.horizonDays) * 24 * 60 * 60_000;
  const slots: string[] = [];

  for (const interval of workHoursForDate(options.workHours, options.day)) {
    const startMin = toMinutes(interval.start);
    const endMin = toMinutes(interval.end);
    for (let cursor = startMin; cursor + duration <= endMin; cursor += step) {
      const start = zonedWallTimeToUtc(options.day, fromMinutes(cursor), timeZone);
      const startMs = start.getTime();
      if (startMs <= nowMs) continue;
      if (startMs < earliest) continue;
      if (startMs > latest) continue;
      const blockedEnd = startMs + (duration + buffer) * 60_000;
      const overlaps = options.busy.some((range) => {
        const busyStart = new Date(range.startsAt).getTime();
        const busyEnd = new Date(range.endsAt).getTime();
        return startMs < busyEnd && blockedEnd > busyStart;
      });
      if (!overlaps) slots.push(start.toISOString());
    }
  }

  return slots;
}

/** Hoje inclusive até `horizonDays` dias à frente. O horário ainda passa pelo relógio em `freeSlots`. */
export function bookableDays(now: Date, horizonDays: number, timeZone = APP_TIME_ZONE): string[] {
  const today = todayInputValue(now, timeZone);
  const count = Math.max(0, horizonDays);
  return Array.from({ length: count + 1 }, (_, index) => addCalendarDays(today, index));
}
