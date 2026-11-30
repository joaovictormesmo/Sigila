"use client";

import { WEEKDAYS, type WorkHours } from "@/lib/work-hours";

export function WorkHoursEditor({
  value,
  onChange,
}: {
  value: WorkHours;
  onChange: (next: WorkHours) => void;
}) {
  return (
    <div className="grid gap-2">
      {WEEKDAYS.map((day) => {
        const interval = value[day.key][0];
        const enabled = Boolean(interval);
        return (
          <div key={day.key} className="grid grid-cols-1 items-center gap-2 text-sm sm:grid-cols-[8.5rem_1fr_1fr]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => {
                  const next = { ...value, [day.key]: event.target.checked ? [{ start: "09:00", end: "18:00" }] : [] };
                  onChange(next);
                }}
              />
              {day.label}
            </label>
            <input
              type="time"
              disabled={!enabled}
              value={interval?.start ?? "09:00"}
              aria-label={`Início de ${day.label}`}
              className="min-h-11 rounded-xl border border-line bg-card px-2 py-2 disabled:opacity-40"
              onChange={(event) => {
                if (!interval) return;
                onChange({ ...value, [day.key]: [{ ...interval, start: event.target.value }] });
              }}
            />
            <input
              type="time"
              disabled={!enabled}
              value={interval?.end ?? "18:00"}
              aria-label={`Fim de ${day.label}`}
              className="min-h-11 rounded-xl border border-line bg-card px-2 py-2 disabled:opacity-40"
              onChange={(event) => {
                if (!interval) return;
                onChange({ ...value, [day.key]: [{ ...interval, end: event.target.value }] });
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
