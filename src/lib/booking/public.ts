import {
  coerceBuffer,
  coerceChangeDeadline,
  coerceHorizon,
  coerceNotice,
  DEFAULT_CANCELLATION_POLICY,
  DEFAULT_CLIENT_NOTES,
} from "@/lib/booking/policy";
import { coerceValidadeMeses } from "@/lib/clinical";
import type { PublicAddon, PublicService, PublicVariant } from "@/lib/booking/selection";

export type PublicStudio = {
  businessName: string;
  profession: string | null;
  phone: string | null;
  slug: string;
  timezone: string;
  workHours: unknown;
  publicKeySpki: string;
  minNoticeMinutes: number;
  horizonDays: number;
  changeDeadlineHours: number;
  cancellationPolicy: string;
  importantNotes: string;
  services: PublicService[];
  busy: Array<{ startsAt: string; endsAt: string }>;
};

export type ManagedLine = {
  name: string;
  kind: string;
  priceCents: number;
  durationMinutes: number;
};

export type ManagedBooking = {
  businessName: string;
  phone: string | null;
  slug: string;
  timezone: string;
  workHours: unknown;
  startsAt: string;
  endsAt: string;
  bufferMinutes: number;
  durationMinutes: number;
  priceCents: number;
  status: string;
  canChange: boolean;
  changeDeadlineHours: number;
  minNoticeMinutes: number;
  horizonDays: number;
  cancellationPolicy: string;
  importantNotes: string;
  lines: ManagedLine[];
  busy: Array<{ startsAt: string; endsAt: string }>;
};

function record(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function busyList(value: unknown): Array<{ startsAt: string; endsAt: string }> {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = record(item);
    if (!row || typeof row.starts_at !== "string" || typeof row.ends_at !== "string") return [];
    return [{ startsAt: row.starts_at, endsAt: row.ends_at }];
  });
}

function variantsOf(value: unknown): PublicVariant[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = record(item);
    if (!row || typeof row.id !== "string" || typeof row.name !== "string") return [];
    return [
      {
        id: row.id,
        name: row.name,
        priceCents: Number(row.price_cents) || 0,
        durationMinutes: Number(row.duration_minutes) || 0,
        sortOrder: Number(row.sort_order) || 0,
      },
    ];
  });
}

function addonsOf(value: unknown): PublicAddon[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = record(item);
    if (!row || typeof row.id !== "string" || typeof row.name !== "string") return [];
    return [
      {
        id: row.id,
        name: row.name,
        priceCents: Number(row.price_cents) || 0,
        extraMinutes: Number(row.extra_minutes) || 0,
        sortOrder: Number(row.sort_order) || 0,
      },
    ];
  });
}

export function parsePublicStudio(data: unknown): PublicStudio | null {
  const row = record(data);
  if (!row || typeof row.business_name !== "string" || typeof row.public_key_spki !== "string") return null;
  const services = Array.isArray(row.services)
    ? row.services.flatMap((item) => {
        const service = record(item);
        if (!service || typeof service.id !== "string" || typeof service.name !== "string") return [];
        const parsed: PublicService = {
          id: service.id,
          name: service.name,
          category: text(service.category) || "Outros",
          durationMinutes: Number(service.duration_minutes) || 0,
          priceCents: Number(service.price_cents) || 0,
          bufferMinutes: coerceBuffer(service.buffer_minutes),
          publicSlug: typeof service.public_slug === "string" ? service.public_slug : null,
          sortOrder: Number(service.sort_order) || 0,
          exigeAnamnese: service.exige_anamnese === true,
          validadeAnamneseMeses: coerceValidadeMeses(service.validade_anamnese_meses),
          recomendaTesteContato: service.recomenda_teste_contato === true,
          variants: variantsOf(service.variants),
          addons: addonsOf(service.addons),
        };
        return [parsed];
      })
    : [];

  return {
    businessName: row.business_name,
    profession: typeof row.profession === "string" ? row.profession : null,
    phone: typeof row.phone === "string" ? row.phone : null,
    slug: text(row.slug),
    timezone: text(row.timezone) || "America/Sao_Paulo",
    workHours: row.work_hours,
    publicKeySpki: row.public_key_spki,
    minNoticeMinutes: coerceNotice(row.booking_min_notice_minutes),
    horizonDays: coerceHorizon(row.booking_horizon_days),
    changeDeadlineHours: coerceChangeDeadline(row.booking_change_deadline_hours),
    cancellationPolicy: typeof row.cancellation_policy === "string" ? row.cancellation_policy : DEFAULT_CANCELLATION_POLICY,
    importantNotes: typeof row.important_notes === "string" ? row.important_notes : DEFAULT_CLIENT_NOTES,
    services,
    busy: busyList(row.busy),
  };
}

export function parseManagedBooking(data: unknown): ManagedBooking | null {
  const row = record(data);
  if (!row || typeof row.business_name !== "string" || typeof row.starts_at !== "string") return null;
  const lines = Array.isArray(row.lines)
    ? row.lines.flatMap((item) => {
        const line = record(item);
        if (!line || typeof line.name !== "string") return [];
        return [
          {
            name: line.name,
            kind: text(line.kind) || "service",
            priceCents: Number(line.price_cents) || 0,
            durationMinutes: Number(line.duration_minutes) || 0,
          },
        ];
      })
    : [];
  return {
    businessName: row.business_name,
    phone: typeof row.phone === "string" ? row.phone : null,
    slug: text(row.slug),
    timezone: text(row.timezone) || "America/Sao_Paulo",
    workHours: row.work_hours,
    startsAt: row.starts_at,
    endsAt: text(row.ends_at),
    bufferMinutes: Number(row.buffer_minutes) || 0,
    durationMinutes: Number(row.duration_minutes) || 0,
    priceCents: Number(row.price_cents) || 0,
    status: text(row.status) || "agendado",
    canChange: row.can_change === true,
    changeDeadlineHours: coerceChangeDeadline(row.change_deadline_hours),
    minNoticeMinutes: coerceNotice(row.booking_min_notice_minutes),
    horizonDays: coerceHorizon(row.booking_horizon_days),
    cancellationPolicy: typeof row.cancellation_policy === "string" ? row.cancellation_policy : "",
    importantNotes: typeof row.important_notes === "string" ? row.important_notes : "",
    lines,
    busy: busyList(row.busy),
  };
}

export function isClientPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13;
}
