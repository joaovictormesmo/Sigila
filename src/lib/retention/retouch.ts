import { addCalendarDays } from "@/lib/time";

/** Dias depois do vencimento em que o convite ainda aparece, até ser dispensado. */
export const RETOUCH_GRACE_DAYS = 30;

export type RetouchVisit = {
  id: string;
  clientId: string | null;
  phoneKey: string | null;
  serviceId: string | null;
  serviceName: string;
  startsOn: string;
  status: string;
  retouchDays: number | null;
};

export type RetouchReminder = {
  appointmentId: string;
  clientId: string | null;
  phoneKey: string | null;
  serviceId: string | null;
  serviceName: string;
  completedOn: string;
  dueOn: string;
};

export function sameClient(
  left: { clientId: string | null; phoneKey: string | null },
  right: { clientId: string | null; phoneKey: string | null },
): boolean {
  if (left.clientId && right.clientId && left.clientId === right.clientId) return true;
  if (left.phoneKey && right.phoneKey && left.phoneKey === right.phoneKey) return true;
  return false;
}

export function previousNoShowCount(
  visits: ReadonlyArray<{ id: string; clientId: string | null; phoneKey: string | null; status: string }>,
  current: { id?: string; clientId: string | null; phoneKey: string | null },
): number {
  if (!current.clientId && !current.phoneKey) return 0;
  return visits.filter(
    (visit) =>
      visit.status === "faltou" &&
      visit.id !== current.id &&
      sameClient(visit, current),
  ).length;
}

function openReturn(status: string): boolean {
  return status === "agendado" || status === "confirmado";
}

/**
 * Concluído que chegou na janela de retoque, sem volta marcada e sem falta/cancelamento.
 * Falta e cancelamento não entram. Uma volta futura (agendada) tira a pessoa da lista.
 */
export function retouchReminders(input: {
  today: string;
  visits: readonly RetouchVisit[];
  dismissedIds: ReadonlySet<string>;
  graceDays?: number;
}): RetouchReminder[] {
  const grace = input.graceDays ?? RETOUCH_GRACE_DAYS;
  const completed = input.visits.filter(
    (visit) => visit.status === "concluido" && Number.isInteger(visit.retouchDays) && (visit.retouchDays ?? 0) >= 1,
  );

  const reminders: RetouchReminder[] = [];
  for (const visit of completed) {
    if (input.dismissedIds.has(visit.id)) continue;
    const days = visit.retouchDays ?? 0;
    const dueOn = addCalendarDays(visit.startsOn, days);
    const lastDay = addCalendarDays(dueOn, grace);
    if (input.today < dueOn || input.today > lastDay) continue;

    const laterCompletion = completed.some(
      (other) =>
        other.id !== visit.id &&
        other.serviceId === visit.serviceId &&
        other.startsOn > visit.startsOn &&
        sameClient(other, visit),
    );
    if (laterCompletion) continue;

    const hasReturn = input.visits.some(
      (other) =>
        other.id !== visit.id &&
        openReturn(other.status) &&
        other.startsOn >= input.today &&
        sameClient(other, visit),
    );
    if (hasReturn) continue;

    reminders.push({
      appointmentId: visit.id,
      clientId: visit.clientId,
      phoneKey: visit.phoneKey,
      serviceId: visit.serviceId,
      serviceName: visit.serviceName,
      completedOn: visit.startsOn,
      dueOn,
    });
  }

  return reminders.sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.serviceName.localeCompare(b.serviceName, "pt-BR"));
}
