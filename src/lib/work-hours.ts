import { weekdayKey } from "@/lib/time";

export const WEEKDAYS = [
  { key: "mon", label: "Segunda" },
  { key: "tue", label: "Terça" },
  { key: "wed", label: "Quarta" },
  { key: "thu", label: "Quinta" },
  { key: "fri", label: "Sexta" },
  { key: "sat", label: "Sábado" },
  { key: "sun", label: "Domingo" },
] as const;

export type WeekdayKey = (typeof WEEKDAYS)[number]["key"];
export type WorkInterval = { start: string; end: string };
export type WorkHours = Record<WeekdayKey, WorkInterval[]>;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_WORK_HOURS: WorkHours = {
  mon: [{ start: "09:00", end: "18:00" }],
  tue: [{ start: "09:00", end: "18:00" }],
  wed: [{ start: "09:00", end: "18:00" }],
  thu: [{ start: "09:00", end: "18:00" }],
  fri: [{ start: "09:00", end: "18:00" }],
  sat: [{ start: "09:00", end: "13:00" }],
  sun: [],
};

export function isWeekdayKey(value: string): value is WeekdayKey {
  return WEEKDAYS.some((day) => day.key === value);
}

export function isValidInterval(interval: WorkInterval): boolean {
  if (!TIME_PATTERN.test(interval.start) || !TIME_PATTERN.test(interval.end)) return false;
  return interval.end > interval.start;
}

export function parseWorkHours(value: unknown): WorkHours {
  if (!value || typeof value !== "object") return DEFAULT_WORK_HOURS;
  const source = value as Record<string, unknown>;
  const next = {} as WorkHours;
  for (const day of WEEKDAYS) {
    const raw = source[day.key];
    if (!Array.isArray(raw)) {
      next[day.key] = [];
      continue;
    }
    next[day.key] = raw.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const interval = item as Partial<WorkInterval>;
      if (!interval.start || !interval.end) return [];
      const parsed = { start: interval.start, end: interval.end };
      return isValidInterval(parsed) ? [parsed] : [];
    });
  }
  return next;
}

export function workHoursForDate(hours: WorkHours, date: string): WorkInterval[] {
  return hours[weekdayKey(date)] ?? [];
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
