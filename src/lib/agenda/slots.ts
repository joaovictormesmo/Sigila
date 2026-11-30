import { APP_TIME_ZONE } from "@/lib/constants";
import { zonedWallTimeToUtc } from "@/lib/time";
import { workHoursForDate, type WorkHours } from "@/lib/work-hours";

export type BusyRange = { startsAt: string; endsAt: string };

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
 * Horários livres de um dia. O passo é a duração do serviço, começando
 * no início de cada faixa do expediente. Um horário que encosta no próximo
 * (10:00–11:00 e 11:00–12:00) não conta como conflito.
 */
export function freeSlots(options: {
  day: string;
  durationMinutes: number;
  workHours: WorkHours;
  busy: BusyRange[];
  now?: Date;
  timeZone?: string;
}): string[] {
  const timeZone = options.timeZone ?? APP_TIME_ZONE;
  if (options.durationMinutes <= 0) return [];
  const nowMs = (options.now ?? new Date()).getTime();
  const slots: string[] = [];

  for (const interval of workHoursForDate(options.workHours, options.day)) {
    const startMin = toMinutes(interval.start);
    const endMin = toMinutes(interval.end);
    for (let cursor = startMin; cursor + options.durationMinutes <= endMin; cursor += options.durationMinutes) {
      const start = zonedWallTimeToUtc(options.day, fromMinutes(cursor), timeZone);
      const endMs = start.getTime() + options.durationMinutes * 60_000;
      if (start.getTime() <= nowMs) continue;
      const overlaps = options.busy.some((range) => {
        const busyStart = new Date(range.startsAt).getTime();
        const busyEnd = new Date(range.endsAt).getTime();
        return start.getTime() < busyEnd && endMs > busyStart;
      });
      if (!overlaps) slots.push(start.toISOString());
    }
  }

  return slots;
}
