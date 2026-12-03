import { appointmentStatusLabel, appointmentStatusTone } from "@/lib/constants";
import { cx } from "@/components/ui";

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cx(
        "inline-flex min-h-7 items-center rounded-full border px-2.5 text-xs font-semibold",
        appointmentStatusTone(status),
      )}
    >
      {appointmentStatusLabel(status)}
    </span>
  );
}

export function NoShowHint({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <p className="text-xs font-medium text-warning">
      {count === 1 ? "1 falta anterior" : `${count} faltas anteriores`}
    </p>
  );
}
