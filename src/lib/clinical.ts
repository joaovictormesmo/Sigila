/**
 * Regras de ficha e teste de contato ligadas ao serviço.
 * Nada daqui vai para o servidor em texto: só decide o que a tela mostra.
 */

import { APP_TIME_ZONE } from "@/lib/constants";
import { addCalendarDays, toDateInput, zonedParts } from "@/lib/time";
import { normalizeServiceName } from "@/lib/services/presets";

export const VISIT_WINDOW_DAYS = 7;
export const DEFAULT_PATCH_VALIDITY_MONTHS = 6;

export const ANAMNESIS_VALIDITY_CHOICES = [
  { value: "", label: "A cada visita" },
  { value: "6", label: "6 meses" },
  { value: "12", label: "12 meses" },
  { value: "24", label: "24 meses" },
] as const;

export type ServiceClinical = {
  id: string;
  exigeAnamnese: boolean;
  validadeAnamneseMeses: number | null;
  recomendaTesteContato: boolean;
  publicSlug?: string | null;
  variants?: ReadonlyArray<{ id: string; name: string }>;
  addons?: ReadonlyArray<{ id: string; name: string }>;
};

export type ServicePickLike = {
  serviceId: string;
  variantId: string | null;
  addonIds: readonly string[];
};

export function coerceValidadeMeses(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number) || number < 1 || number > 36) return null;
  return number;
}

export function mentionsHenna(name: string): boolean {
  return normalizeServiceName(name).includes("henna");
}

export function addMonthsIso(date: string, months: number): string {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1 + months, day));
  return shifted.toISOString().slice(0, 10);
}

export function calendarDay(iso: string, timeZone = APP_TIME_ZONE): string {
  const parts = zonedParts(new Date(iso), timeZone);
  return toDateInput(parts.year, parts.month, parts.day);
}

/** Validade em meses, ou null quando qualquer serviço pede ficha a cada visita. */
export function strictestValidity(months: ReadonlyArray<number | null>): number | null {
  if (months.length === 0) return null;
  if (months.some((item) => item == null)) return null;
  return Math.min(...months.map((item) => item as number));
}

export function anamnesisCovers(input: {
  signedAt: string;
  appointmentStart: string;
  validadeMeses: number | null;
  timeZone?: string;
}): boolean {
  const timeZone = input.timeZone ?? APP_TIME_ZONE;
  const signedDay = calendarDay(input.signedAt, timeZone);
  const visitDay = calendarDay(input.appointmentStart, timeZone);
  if (signedDay > visitDay) return false;
  if (input.validadeMeses == null) {
    const earliest = addCalendarDays(visitDay, -VISIT_WINDOW_DAYS);
    return signedDay >= earliest;
  }
  return visitDay <= addMonthsIso(signedDay, input.validadeMeses);
}

export type FichaBadge = "pendente" | "aguardando_cofre" | "vencida" | "em_dia";

export const FICHA_BADGE_LABEL: Record<FichaBadge, string> = {
  pendente: "Ficha pendente",
  aguardando_cofre: "Cadastro aguardando cofre",
  vencida: "Ficha vencida",
  em_dia: "Ficha em dia",
};

export function fichaStatus(input: {
  vaultUnlocked: boolean;
  requires: boolean;
  validadeMeses: number | null;
  signedAt: string | null;
  pendingMatch: boolean;
  appointmentStart: string;
  timeZone?: string;
}): FichaBadge | null {
  if (!input.requires) return null;
  if (!input.vaultUnlocked) return "pendente";
  if (input.pendingMatch) return "aguardando_cofre";
  if (!input.signedAt) return "pendente";
  if (
    anamnesisCovers({
      signedAt: input.signedAt,
      appointmentStart: input.appointmentStart,
      validadeMeses: input.validadeMeses,
      timeZone: input.timeZone,
    })
  ) {
    return "em_dia";
  }
  if (input.validadeMeses == null) return "pendente";
  return "vencida";
}

export function selectionRequiresAnamnesis(
  services: readonly ServiceClinical[],
  picks: readonly ServicePickLike[],
): boolean {
  return picks.some((pick) => services.find((service) => service.id === pick.serviceId)?.exigeAnamnese === true);
}

export function selectionRecommendsPatch(
  services: readonly ServiceClinical[],
  picks: readonly ServicePickLike[],
): boolean {
  return picks.some((pick) => {
    const service = services.find((item) => item.id === pick.serviceId);
    if (!service) return false;
    if (service.recomendaTesteContato) return true;
    const variant = service.variants?.find((item) => item.id === pick.variantId);
    if (variant && mentionsHenna(variant.name)) return true;
    return pick.addonIds.some((addonId) => {
      const addon = service.addons?.find((item) => item.id === addonId);
      return addon ? mentionsHenna(addon.name) : false;
    });
  });
}

export function intakeServiceSlug(
  services: readonly ServiceClinical[],
  picks: readonly ServicePickLike[],
): string | null {
  for (const pick of picks) {
    const service = services.find((item) => item.id === pick.serviceId);
    if (!service?.exigeAnamnese) continue;
    const slug = service.publicSlug?.trim() || service.id;
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return slug;
  }
  return null;
}

export function intakeLink(origin: string, studioSlug: string, serviceSlug?: string | null): string {
  const base = `${origin.replace(/\/$/, "")}/c/${studioSlug}`;
  if (!serviceSlug) return base;
  return `${base}?servico=${encodeURIComponent(serviceSlug)}`;
}

export function samePhone(left: string, right: string): boolean {
  const digits = (value: string) => value.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  const a = digits(left);
  const b = digits(right);
  return a.length >= 8 && a === b;
}

export type AppointmentClinicalInput = {
  id: string;
  exige_anamnese?: boolean;
  validade_anamnese_meses?: number | null;
  recomenda_teste_contato?: boolean;
};

export function appointmentClinical(
  services: readonly AppointmentClinicalInput[],
  items: ReadonlyArray<{ service_id: string | null; name: string; kind: string }>,
  primaryServiceId: string | null,
): { requiresAnamnesis: boolean; validadeMeses: number | null; recommendsPatch: boolean } {
  const ids = new Set<string>();
  if (primaryServiceId) ids.add(primaryServiceId);
  for (const item of items) {
    if (item.kind === "service" && item.service_id) ids.add(item.service_id);
  }
  const linked = [...ids].flatMap((id) => {
    const service = services.find((item) => item.id === id);
    return service ? [service] : [];
  });
  const requiring = linked.filter((service) => service.exige_anamnese === true);
  return {
    requiresAnamnesis: requiring.length > 0,
    validadeMeses: strictestValidity(requiring.map((service) => coerceValidadeMeses(service.validade_anamnese_meses))),
    recommendsPatch:
      linked.some((service) => service.recomenda_teste_contato === true) ||
      items.some((item) => mentionsHenna(item.name)),
  };
}
