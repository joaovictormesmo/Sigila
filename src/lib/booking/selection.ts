import { SERVICE_CATEGORIES, type ServiceCategory } from "@/lib/booking/categories";

export type PublicVariant = {
  id: string;
  name: string;
  priceCents: number;
  durationMinutes: number;
  sortOrder: number;
};

export type PublicAddon = {
  id: string;
  name: string;
  priceCents: number;
  extraMinutes: number;
  sortOrder: number;
};

export type PublicService = {
  id: string;
  name: string;
  category: string;
  durationMinutes: number;
  priceCents: number;
  bufferMinutes: number;
  publicSlug: string | null;
  sortOrder: number;
  exigeAnamnese: boolean;
  validadeAnamneseMeses: number | null;
  recomendaTesteContato: boolean;
  variants: PublicVariant[];
  addons: PublicAddon[];
};

export type ServicePick = {
  serviceId: string;
  variantId: string | null;
  addonIds: string[];
};

export type QuoteLine = {
  key: string;
  label: string;
  priceCents: number;
  durationMinutes: number;
};

export type VisitQuote = {
  ok: boolean;
  lines: QuoteLine[];
  priceCents: number;
  durationMinutes: number;
  /** Maior respiro entre os serviços. Não entra na duração que a cliente vê. */
  bufferMinutes: number;
};

export function categoryRank(category: string): number {
  const index = SERVICE_CATEGORIES.indexOf(category as ServiceCategory);
  if (index >= 0) return index;
  return SERVICE_CATEGORIES.length;
}

export function sortByCatalog<T extends { category: string; sortOrder: number; name: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const byCategory = categoryRank(a.category) - categoryRank(b.category);
    if (byCategory !== 0) return byCategory;
    if (categoryRank(a.category) === SERVICE_CATEGORIES.length && a.category !== b.category) {
      return a.category.localeCompare(b.category, "pt-BR");
    }
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.name.localeCompare(b.name, "pt-BR");
  });
}

export function groupByCategory<T extends { category: string; sortOrder: number; name: string }>(
  rows: T[],
): Array<{ category: string; items: T[] }> {
  const groups: Array<{ category: string; items: T[] }> = [];
  for (const row of sortByCatalog(rows)) {
    const last = groups[groups.length - 1];
    if (!last || last.category !== row.category) groups.push({ category: row.category, items: [row] });
    else last.items.push(row);
  }
  return groups;
}

export function serviceFromPrice(service: PublicService): number {
  if (service.variants.length === 0) return service.priceCents;
  return Math.min(...service.variants.map((variant) => variant.priceCents));
}

export function serviceFromDuration(service: PublicService): number {
  if (service.variants.length === 0) return service.durationMinutes;
  return Math.min(...service.variants.map((variant) => variant.durationMinutes));
}

/**
 * Soma preço e duração visível. O respiro é o maior entre os serviços escolhidos,
 * porque a limpeza acontece uma vez, no fim do atendimento.
 */
export function quoteVisit(services: readonly PublicService[], picks: readonly ServicePick[]): VisitQuote {
  const lines: QuoteLine[] = [];
  let bufferMinutes = 0;
  let ok = picks.length > 0;

  for (const pick of picks) {
    const service = services.find((item) => item.id === pick.serviceId);
    if (!service) {
      ok = false;
      continue;
    }
    bufferMinutes = Math.max(bufferMinutes, service.bufferMinutes);
    if (service.variants.length > 0) {
      const variant = service.variants.find((item) => item.id === pick.variantId);
      if (!variant) {
        ok = false;
        continue;
      }
      lines.push({
        key: `${service.id}:${variant.id}`,
        label: `${service.name} · ${variant.name}`,
        priceCents: variant.priceCents,
        durationMinutes: variant.durationMinutes,
      });
    } else if (pick.variantId) {
      ok = false;
      continue;
    } else {
      lines.push({
        key: service.id,
        label: service.name,
        priceCents: service.priceCents,
        durationMinutes: service.durationMinutes,
      });
    }

    const seenAddons = new Set<string>();
    for (const addonId of pick.addonIds) {
      if (seenAddons.has(addonId)) {
        ok = false;
        continue;
      }
      seenAddons.add(addonId);
      const addon = service.addons.find((item) => item.id === addonId);
      if (!addon) {
        ok = false;
        continue;
      }
      lines.push({
        key: `${service.id}:addon:${addon.id}`,
        label: addon.name,
        priceCents: addon.priceCents,
        durationMinutes: addon.extraMinutes,
      });
    }
  }

  return {
    ok,
    lines,
    priceCents: lines.reduce((sum, line) => sum + line.priceCents, 0),
    durationMinutes: lines.reduce((sum, line) => sum + line.durationMinutes, 0),
    bufferMinutes: picks.length > 0 ? bufferMinutes : 0,
  };
}

export function reorderIds(ids: readonly string[], id: string, direction: -1 | 1): Array<{ id: string; sortOrder: number }> | null {
  const index = ids.indexOf(id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= ids.length) return null;
  const next = ids.slice();
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item!);
  return next.map((entry, order) => ({ id: entry, sortOrder: order * 10 }));
}

export function servicePublicUrl(origin: string, studioSlug: string, serviceSlug: string): string {
  const base = origin.replace(/\/$/, "");
  return `${base}/b/${studioSlug}?servico=${encodeURIComponent(serviceSlug)}`;
}

export function manageBookingUrl(origin: string, studioSlug: string, token: string): string {
  const base = origin.replace(/\/$/, "");
  return `${base}/b/${studioSlug}/r#${token}`;
}

export function readManageTokenFromHash(hash: string): string {
  const token = hash.replace(/^#/, "").trim();
  if (token.length < 20 || token.length > 128) return "";
  if (!/^[a-zA-Z0-9_-]+$/.test(token)) return "";
  return token;
}
