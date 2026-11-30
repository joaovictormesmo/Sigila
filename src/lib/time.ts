import { APP_TIME_ZONE } from "@/lib/constants";

export type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

/**
 * Partes do relógio de parede em um fuso.
 * O Brasil não usa horário de verão desde 2019, mas a conta usa o fuso
 * de verdade (Intl), então o código não fica preso no "-03:00" para sempre.
 */
export function zonedParts(date: Date, timeZone = APP_TIME_ZONE): ZonedParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? "0";
  let hour = Number(read("hour"));
  if (hour === 24) hour = 0;
  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    hour,
    minute: Number(read("minute")),
    second: Number(read("second")),
  };
}

function zoneOffsetMs(timeZone: string, date: Date): number {
  const parts = zonedParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - date.getTime();
}

/** Converte "2026-11-05" + "12:00" no fuso informado para um instante UTC. */
export function zonedWallTimeToUtc(
  date: string,
  time: string,
  timeZone = APP_TIME_ZONE,
): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const offset = zoneOffsetMs(timeZone, guess);
  let utc = new Date(guess.getTime() - offset);
  const offsetAgain = zoneOffsetMs(timeZone, utc);
  if (offsetAgain !== offset) {
    utc = new Date(guess.getTime() - offsetAgain);
  }
  return utc;
}

export function inYearMonth(
  iso: string,
  year: number,
  month: number,
  timeZone = APP_TIME_ZONE,
): boolean {
  const parts = zonedParts(new Date(iso), timeZone);
  return parts.year === year && parts.month === month;
}

/** "2026-11-05" está nesse mês? Datas de calendário, sem hora. */
export function calendarDateInMonth(date: string, year: number, month: number): boolean {
  const [y, m] = date.split("-").map(Number);
  return y === year && m === month;
}

export function todayInputValue(now = new Date(), timeZone = APP_TIME_ZONE): string {
  const parts = zonedParts(now, timeZone);
  return toDateInput(parts.year, parts.month, parts.day);
}

export function currentMonthValue(now = new Date(), timeZone = APP_TIME_ZONE): string {
  const parts = zonedParts(now, timeZone);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}`;
}

export function toDateInput(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function addCalendarDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}

export function zonedDayBounds(
  date: string,
  timeZone = APP_TIME_ZONE,
): { startIso: string; endIso: string } {
  const start = zonedWallTimeToUtc(date, "00:00", timeZone);
  const end = zonedWallTimeToUtc(addCalendarDays(date, 1), "00:00", timeZone);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

const WEEKDAY_BY_SHORT: Record<string, "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

export function weekdayKey(date: string, timeZone = APP_TIME_ZONE) {
  const instant = zonedWallTimeToUtc(date, "12:00", timeZone);
  const short = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
  }).format(instant);
  return WEEKDAY_BY_SHORT[short] ?? "mon";
}

export function formatDayLabel(date: string, timeZone = APP_TIME_ZONE): string {
  const instant = zonedWallTimeToUtc(date, "12:00", timeZone);
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone,
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(instant);
}

export function formatTime(iso: string, timeZone = APP_TIME_ZONE): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string, timeZone = APP_TIME_ZONE): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatMonth(year: number, month: number, timeZone = APP_TIME_ZONE): string {
  const instant = zonedWallTimeToUtc(
    `${year}-${String(month).padStart(2, "0")}-01`,
    "12:00",
    timeZone,
  );
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone,
    month: "long",
    year: "numeric",
  }).format(instant);
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours > 0 && rest > 0) return `${hours} h ${rest} min`;
  if (hours === 1) return "1 hora";
  if (hours > 1) return `${hours} horas`;
  return `${rest} min`;
}
