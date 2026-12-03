"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PublicBookingFlow } from "@/components/booking/public-flow";
import { bookableDays, freeSlots } from "@/lib/agenda/slots";
import { previewStudio } from "@/lib/booking/preview";
import { quoteVisit, type ServicePick } from "@/lib/booking/selection";
import { parseWorkHours, workHoursForDate } from "@/lib/work-hours";

export function DevReserva() {
  const params = useSearchParams();
  const stepParam = Number(params.get("passo") ?? "1");
  const step = stepParam === 2 || stepParam === 3 ? stepParam : 1;
  const studio = useMemo(() => previewStudio(), []);
  const picks = useMemo<ServicePick[]>(
    () => [
      { serviceId: "design-sobrancelha", variantId: "design-sobrancelha-1", addonIds: ["design-sobrancelha-extra-0"] },
      { serviceId: "micro-labial", variantId: null, addonIds: ["micro-labial-extra-0"] },
    ],
    [],
  );
  const quote = quoteVisit(studio.services, picks);
  const hours = parseWorkHours(studio.workHours);
  const [now] = useState(() => new Date());
  const days = bookableDays(now, studio.horizonDays, studio.timezone);
  const day =
    days.find((item) => {
      if (workHoursForDate(hours, item).length === 0) return false;
      return (
        freeSlots({
          day: item,
          durationMinutes: quote.durationMinutes,
          bufferMinutes: quote.bufferMinutes,
          workHours: hours,
          busy: studio.busy,
          now,
          timeZone: studio.timezone,
          minNoticeMinutes: studio.minNoticeMinutes,
          horizonDays: studio.horizonDays,
        }).length > 0
      );
    }) ?? days[0];
  const slots = freeSlots({
    day,
    durationMinutes: quote.durationMinutes,
    bufferMinutes: quote.bufferMinutes,
    workHours: hours,
    busy: studio.busy,
    now,
    timeZone: studio.timezone,
    minNoticeMinutes: studio.minNoticeMinutes,
    horizonDays: studio.horizonDays,
  });

  return (
    <PublicBookingFlow
      slug={studio.slug}
      studio={studio}
      preview
      serviceSlug={step === 1 ? "micropigmentacao" : null}
      startStep={step}
      startPicks={step === 1 ? undefined : picks}
      startDay={step === 1 ? undefined : day}
      startSlot={step === 3 ? (slots[0] ?? null) : null}
    />
  );
}
