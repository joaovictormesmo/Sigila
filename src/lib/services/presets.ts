/**
 * Sugestões de estética. O preço é um ponto de partida: a profissional edita.
 * Nome igual (sem acento, sem diferença de maiúscula) não entra de novo.
 */

export type ServicePreset = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
  materialCostCents: number;
};

export const SERVICE_PRESETS: readonly ServicePreset[] = [
  { id: "design-sobrancelha", name: "Design de sobrancelha", durationMinutes: 40, priceCents: 4500, materialCostCents: 0 },
  { id: "micropigmentacao", name: "Micropigmentação", durationMinutes: 120, priceCents: 45000, materialCostCents: 2500 },
  { id: "nanopigmentacao", name: "Nanopigmentação", durationMinutes: 120, priceCents: 48000, materialCostCents: 2500 },
  { id: "micro-labial", name: "Micro labial", durationMinutes: 90, priceCents: 38000, materialCostCents: 2000 },
  { id: "design-henna", name: "Design com henna", durationMinutes: 50, priceCents: 7000, materialCostCents: 500 },
  { id: "brow-lamination", name: "Brow lamination", durationMinutes: 45, priceCents: 13000, materialCostCents: 800 },
  { id: "lash-lifting", name: "Lash lifting", durationMinutes: 60, priceCents: 14000, materialCostCents: 800 },
  { id: "extensao-cilios", name: "Extensão de cílios", durationMinutes: 120, priceCents: 18000, materialCostCents: 2000 },
  { id: "limpeza-pele", name: "Limpeza de pele", durationMinutes: 60, priceCents: 12000, materialCostCents: 1500 },
  { id: "retoque", name: "Retoque / manutenção", durationMinutes: 60, priceCents: 15000, materialCostCents: 1000 },
];

/** Os quatro que o estúdio de sobrancelha e lábio mais pede no começo. */
export const CORE_PRESET_IDS = [
  "design-sobrancelha",
  "micropigmentacao",
  "nanopigmentacao",
  "micro-labial",
] as const;

export function normalizeServiceName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ");
}

export function presetsById(ids: readonly string[]): ServicePreset[] {
  const wanted = new Set(ids);
  return SERVICE_PRESETS.filter((preset) => wanted.has(preset.id));
}

/** Devolve só o que ainda não existe na lista, na ordem das sugestões. */
export function presetsMissing(existingNames: readonly string[], presets: readonly ServicePreset[]): ServicePreset[] {
  const taken = new Set(existingNames.map(normalizeServiceName));
  return presets.filter((preset) => !taken.has(normalizeServiceName(preset.name)));
}
