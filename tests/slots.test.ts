import { describe, expect, it } from "vitest";
import { bookableDays, freeSlots } from "@/lib/agenda/slots";
import { canClientChange, isInsideBookingWindow } from "@/lib/booking/policy";
import { quoteVisit, type PublicService, type ServicePick } from "@/lib/booking/selection";
import { zonedWallTimeToUtc } from "@/lib/time";
import type { WorkHours } from "@/lib/work-hours";
import { DEFAULT_WORK_HOURS } from "@/lib/work-hours";

const monday = "2026-12-07";
const tuesday = "2026-12-08";
const now = zonedWallTimeToUtc(monday, "08:00");

const morningOnly: WorkHours = {
  ...DEFAULT_WORK_HOURS,
  mon: [{ start: "09:00", end: "12:00" }],
};

function at(day: string, time: string): string {
  return zonedWallTimeToUtc(day, time).toISOString();
}

function slotTimes(slots: string[]): string[] {
  return slots.map((iso) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(iso)),
  );
}

describe("horários com respiro e duração somada", () => {
  it("usa grade de 15 minutos e deixa encostar sem conflito", () => {
    const slots = freeSlots({
      day: monday,
      durationMinutes: 60,
      workHours: DEFAULT_WORK_HOURS,
      busy: [{ startsAt: at(monday, "09:00"), endsAt: at(monday, "10:00") }],
      now,
      minNoticeMinutes: 0,
      horizonDays: 30,
    });
    const times = slotTimes(slots);
    expect(times).not.toContain("09:00");
    expect(times).not.toContain("09:15");
    expect(times).toContain("10:00");
    expect(times).toContain("10:15");
  });

  it("o respiro já gravado no atendimento ocupado fecha o horário seguinte", () => {
    const slots = freeSlots({
      day: monday,
      durationMinutes: 60,
      bufferMinutes: 0,
      workHours: DEFAULT_WORK_HOURS,
      busy: [{ startsAt: at(monday, "10:00"), endsAt: at(monday, "11:30") }],
      now,
      minNoticeMinutes: 0,
      horizonDays: 30,
    });
    const times = slotTimes(slots);
    expect(times).not.toContain("10:00");
    expect(times).not.toContain("11:00");
    expect(times).toContain("11:30");
  });

  it("o respiro do horário novo bloqueia mesmo quando a duração visível caberia", () => {
    const slots = freeSlots({
      day: monday,
      durationMinutes: 60,
      bufferMinutes: 30,
      workHours: DEFAULT_WORK_HOURS,
      busy: [{ startsAt: at(monday, "12:00"), endsAt: at(monday, "13:00") }],
      now,
      minNoticeMinutes: 0,
      horizonDays: 30,
    });
    const times = slotTimes(slots);
    expect(times).toContain("10:00");
    expect(times).not.toContain("11:00");
    expect(times).not.toContain("12:00");
    expect(times).toContain("13:00");
  });

  it("a duração somada de mais de um serviço precisa caber na faixa", () => {
    const single = freeSlots({
      day: monday,
      durationMinutes: 60,
      workHours: morningOnly,
      busy: [],
      now,
      minNoticeMinutes: 0,
      horizonDays: 30,
    });
    const combined = freeSlots({
      day: monday,
      durationMinutes: 100,
      workHours: morningOnly,
      busy: [],
      now,
      minNoticeMinutes: 0,
      horizonDays: 30,
    });
    expect(slotTimes(single)).toContain("11:00");
    expect(slotTimes(combined)).toContain("10:00");
    expect(slotTimes(combined)).toContain("10:15");
    expect(slotTimes(combined)).not.toContain("10:30");
    expect(slotTimes(combined)).not.toContain("11:00");
  });

  it("a duração visível precisa caber no expediente e o respiro pode passar do fechamento", () => {
    const slots = freeSlots({
      day: monday,
      durationMinutes: 60,
      bufferMinutes: 30,
      workHours: morningOnly,
      busy: [],
      now,
      minNoticeMinutes: 0,
      horizonDays: 30,
    });
    const times = slotTimes(slots);
    expect(times).toContain("11:00");
    expect(times).not.toContain("11:15");
  });

  it("respeita a antecedência mínima", () => {
    const slots = freeSlots({
      day: monday,
      durationMinutes: 60,
      workHours: DEFAULT_WORK_HOURS,
      busy: [],
      now,
      minNoticeMinutes: 120,
      horizonDays: 30,
    });
    const times = slotTimes(slots);
    expect(times).not.toContain("09:00");
    expect(times).toContain("10:00");
    expect(isInsideBookingWindow(new Date(at(monday, "10:00")), now, 120, 30)).toBe(true);
    expect(isInsideBookingWindow(new Date(at(monday, "09:00")), now, 120, 30)).toBe(false);
  });

  it("respeita até quantos dias no futuro", () => {
    const tooFar = freeSlots({
      day: tuesday,
      durationMinutes: 60,
      workHours: DEFAULT_WORK_HOURS,
      busy: [],
      now,
      minNoticeMinutes: 0,
      horizonDays: 1,
    });
    const inside = freeSlots({
      day: tuesday,
      durationMinutes: 60,
      workHours: DEFAULT_WORK_HOURS,
      busy: [],
      now,
      minNoticeMinutes: 0,
      horizonDays: 2,
    });
    expect(tooFar).toEqual([]);
    expect(slotTimes(inside)).toContain("09:00");
    expect(bookableDays(now, 1)).toEqual([monday, tuesday]);
  });
});

describe("prazo para a cliente alterar", () => {
  const starts = new Date("2026-12-07T15:00:00.000Z");

  it("permite no instante exato e recusa um minuto depois", () => {
    const exactly = new Date(starts.getTime() - 12 * 3_600_000);
    expect(canClientChange(starts, exactly, 12)).toBe(true);
    expect(canClientChange(starts, new Date(exactly.getTime() + 60_000), 12)).toBe(false);
  });

  it("usa o prazo configurado", () => {
    const withinDay = new Date(starts.getTime() - 20 * 3_600_000);
    expect(canClientChange(starts, withinDay, 24)).toBe(false);
    expect(canClientChange(starts, withinDay, 12)).toBe(true);
  });
});

describe("orçamento de vários serviços", () => {
  const services: PublicService[] = [
    {
      id: "design",
      name: "Design de sobrancelha",
      category: "Sobrancelhas",
      durationMinutes: 40,
      priceCents: 4500,
      bufferMinutes: 10,
      publicSlug: "design-sobrancelha",
      sortOrder: 0,
      exigeAnamnese: false,
      validadeAnamneseMeses: null,
      recomendaTesteContato: false,
      variants: [
        { id: "simples", name: "Simples", priceCents: 4500, durationMinutes: 40, sortOrder: 0 },
        { id: "henna", name: "Com henna", priceCents: 7000, durationMinutes: 50, sortOrder: 1 },
      ],
      addons: [{ id: "extra-henna", name: "Henna", priceCents: 2500, extraMinutes: 15, sortOrder: 0 }],
    },
    {
      id: "labial",
      name: "Micro labial",
      category: "Lábios",
      durationMinutes: 90,
      priceCents: 38000,
      bufferMinutes: 15,
      publicSlug: "micro-labial",
      sortOrder: 1,
      exigeAnamnese: true,
      validadeAnamneseMeses: 12,
      recomendaTesteContato: true,
      variants: [],
      addons: [{ id: "hidra", name: "Hidratação labial", priceCents: 3000, extraMinutes: 10, sortOrder: 0 }],
    },
  ];

  it("soma opção e extra e fica com o maior respiro, fora da duração visível", () => {
    const picks: ServicePick[] = [
      { serviceId: "design", variantId: "henna", addonIds: [] },
      { serviceId: "labial", variantId: null, addonIds: ["hidra"] },
    ];
    const quote = quoteVisit(services, picks);
    expect(quote.ok).toBe(true);
    expect(quote.priceCents).toBe(7000 + 38000 + 3000);
    expect(quote.durationMinutes).toBe(50 + 90 + 10);
    expect(quote.bufferMinutes).toBe(15);
    expect(quote.lines.map((line) => line.label)).toEqual([
      "Design de sobrancelha · Com henna",
      "Micro labial",
      "Hidratação labial",
    ]);
    expect(quote.lines.every((line) => !line.label.toLowerCase().includes("respiro"))).toBe(true);
  });

  it("não fecha o orçamento sem a opção quando o serviço tem variantes", () => {
    const quote = quoteVisit(services, [{ serviceId: "design", variantId: null, addonIds: [] }]);
    expect(quote.ok).toBe(false);
  });
});
