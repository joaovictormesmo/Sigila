import { DEFAULT_CANCELLATION_POLICY, DEFAULT_CLIENT_NOTES } from "@/lib/booking/policy";
import type { PublicStudio } from "@/lib/booking/public";
import type { PublicService } from "@/lib/booking/selection";
import { SERVICE_PRESETS } from "@/lib/services/presets";
import { DEFAULT_WORK_HOURS } from "@/lib/work-hours";

/** Estúdio fictício para a prévia local. Não grava nada e não leva ficha. */
export function previewStudio(): PublicStudio {
  const services: PublicService[] = SERVICE_PRESETS.map((preset, index) => ({
    id: preset.id,
    name: preset.name,
    category: preset.category,
    durationMinutes: preset.durationMinutes,
    priceCents: preset.priceCents,
    bufferMinutes: preset.bufferMinutes,
    publicSlug: preset.id,
    sortOrder: index * 10,
    exigeAnamnese: preset.exigeAnamnese,
    validadeAnamneseMeses: preset.validadeAnamneseMeses,
    recomendaTesteContato: preset.recomendaTesteContato,
    variants: preset.variants.map((variant, variantIndex) => ({
      id: `${preset.id}-${variantIndex}`,
      name: variant.name,
      priceCents: variant.priceCents,
      durationMinutes: variant.durationMinutes,
      sortOrder: variantIndex,
    })),
    addons: preset.addons.map((addon, addonIndex) => ({
      id: `${preset.id}-extra-${addonIndex}`,
      name: addon.name,
      priceCents: addon.priceCents,
      extraMinutes: addon.extraMinutes,
      sortOrder: addonIndex,
    })),
  }));

  return {
    businessName: "Estúdio Ana",
    profession: "estetica",
    phone: "11999990000",
    slug: "estudio-ana",
    timezone: "America/Sao_Paulo",
    workHours: DEFAULT_WORK_HOURS,
    publicKeySpki: "preview",
    minNoticeMinutes: 120,
    horizonDays: 30,
    changeDeadlineHours: 24,
    cancellationPolicy: DEFAULT_CANCELLATION_POLICY,
    importantNotes: DEFAULT_CLIENT_NOTES,
    services,
    busy: [],
  };
}
