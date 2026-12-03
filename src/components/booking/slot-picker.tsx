"use client";

import { formatDayLabel, formatTime } from "@/lib/time";

export function DayStrip({
  days,
  day,
  onPick,
}: {
  days: string[];
  day: string;
  onPick: (day: string) => void;
}) {
  return (
    <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1" role="listbox" aria-label="Dias">
      {days.map((item) => {
        const label = formatDayLabel(item);
        const [weekday, rest] = label.split(",");
        const selected = item === day;
        return (
          <button
            key={item}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onPick(item)}
            className={`flex min-h-14 min-w-[4.5rem] shrink-0 snap-start flex-col items-center justify-center rounded-2xl border px-3 transition-colors duration-200 ${
              selected ? "border-transparent bg-primary text-on-primary" : "border-line bg-card text-ink"
            }`}
          >
            <span className={`text-xs capitalize ${selected ? "text-on-primary/80" : "text-ink-soft"}`}>
              {weekday?.split("-")[0]}
            </span>
            <span className="text-base font-semibold">{rest?.trim().split(" ")[0]}</span>
          </button>
        );
      })}
    </div>
  );
}

export function SlotGrid({
  slots,
  slot,
  onPick,
}: {
  slots: string[];
  slot: string | null;
  onPick: (slot: string) => void;
}) {
  if (slots.length === 0) return null;
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="listbox" aria-label="Horários">
      {slots.map((item) => {
        const selected = item === slot;
        return (
          <button
            key={item}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onPick(item)}
            className={`min-h-11 rounded-xl border text-base transition-colors duration-200 ${
              selected ? "border-transparent bg-primary font-semibold text-on-primary" : "border-line bg-card"
            }`}
          >
            {formatTime(item)}
          </button>
        );
      })}
    </div>
  );
}
