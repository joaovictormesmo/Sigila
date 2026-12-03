/**
 * Sugestões de estética. O preço é um ponto de partida: a profissional edita.
 * Nome igual (sem acento, sem diferença de maiúscula) não entra de novo.
 * Serviço já cadastrado não é reescrito: categoria, opção e respiro valem
 * para o que for adicionado a partir daqui.
 */

import type { BufferMinutes } from "@/lib/booking/policy";
import type { ServiceCategory } from "@/lib/booking/categories";

export type ServicePresetVariant = {
  name: string;
  durationMinutes: number;
  priceCents: number;
};

export type ServicePresetAddon = {
  name: string;
  priceCents: number;
  extraMinutes: number;
};

export type ServicePreset = {
  id: string;
  name: string;
  category: ServiceCategory;
  durationMinutes: number;
  priceCents: number;
  materialCostCents: number;
  bufferMinutes: BufferMinutes;
  /** Procedimento invasivo pede ficha. Design simples fica opcional. */
  exigeAnamnese: boolean;
  /** null = a cada visita. Não reescreve serviço que a profissional já salvou. */
  validadeAnamneseMeses: number | null;
  recomendaTesteContato: boolean;
  /** Null não gera lembrete. Não altera serviço que a profissional já salvou. */
  retouchDays: number | null;
  variants: readonly ServicePresetVariant[];
  addons: readonly ServicePresetAddon[];
};

export const SERVICE_PRESETS: readonly ServicePreset[] = [
  {
    id: "design-sobrancelha",
    name: "Design de sobrancelha",
    category: "Sobrancelhas",
    durationMinutes: 40,
    priceCents: 4500,
    materialCostCents: 0,
    bufferMinutes: 10,
    exigeAnamnese: false,
    validadeAnamneseMeses: null,
    recomendaTesteContato: false,
    retouchDays: 21,
    variants: [
      { name: "Simples", durationMinutes: 40, priceCents: 4500 },
      { name: "Com henna", durationMinutes: 50, priceCents: 7000 },
    ],
    addons: [{ name: "Henna", priceCents: 2500, extraMinutes: 15 }],
  },
  {
    id: "micropigmentacao",
    name: "Micropigmentação",
    category: "Sobrancelhas",
    durationMinutes: 120,
    priceCents: 45000,
    materialCostCents: 2500,
    bufferMinutes: 20,
    exigeAnamnese: true,
    validadeAnamneseMeses: 12,
    recomendaTesteContato: true,
    retouchDays: 30,
    variants: [
      { name: "Fio a fio", durationMinutes: 150, priceCents: 52000 },
      { name: "Shadow", durationMinutes: 120, priceCents: 45000 },
    ],
    addons: [],
  },
  {
    id: "nanopigmentacao",
    name: "Nanopigmentação",
    category: "Sobrancelhas",
    durationMinutes: 120,
    priceCents: 48000,
    materialCostCents: 2500,
    bufferMinutes: 20,
    exigeAnamnese: true,
    validadeAnamneseMeses: 12,
    recomendaTesteContato: true,
    retouchDays: 30,
    variants: [],
    addons: [],
  },
  {
    id: "micro-labial",
    name: "Micro labial",
    category: "Lábios",
    durationMinutes: 90,
    priceCents: 38000,
    materialCostCents: 2000,
    bufferMinutes: 15,
    exigeAnamnese: true,
    validadeAnamneseMeses: 12,
    recomendaTesteContato: true,
    retouchDays: 30,
    variants: [],
    addons: [{ name: "Hidratação labial", priceCents: 3000, extraMinutes: 10 }],
  },
  {
    id: "brow-lamination",
    name: "Brow lamination",
    category: "Sobrancelhas",
    durationMinutes: 45,
    priceCents: 13000,
    materialCostCents: 800,
    bufferMinutes: 10,
    exigeAnamnese: false,
    validadeAnamneseMeses: null,
    recomendaTesteContato: false,
    retouchDays: null,
    variants: [],
    addons: [],
  },
  {
    id: "lash-lifting",
    name: "Lash lifting",
    category: "Cílios",
    durationMinutes: 60,
    priceCents: 14000,
    materialCostCents: 800,
    bufferMinutes: 15,
    exigeAnamnese: false,
    validadeAnamneseMeses: null,
    recomendaTesteContato: false,
    retouchDays: 21,
    variants: [],
    addons: [],
  },
  {
    id: "extensao-cilios",
    name: "Extensão de cílios",
    category: "Cílios",
    durationMinutes: 120,
    priceCents: 18000,
    materialCostCents: 2000,
    bufferMinutes: 15,
    exigeAnamnese: false,
    validadeAnamneseMeses: null,
    recomendaTesteContato: false,
    retouchDays: null,
    variants: [],
    addons: [],
  },
  {
    id: "limpeza-pele",
    name: "Limpeza de pele",
    category: "Pele",
    durationMinutes: 60,
    priceCents: 12000,
    materialCostCents: 1500,
    bufferMinutes: 15,
    exigeAnamnese: false,
    validadeAnamneseMeses: null,
    recomendaTesteContato: false,
    retouchDays: null,
    variants: [],
    addons: [],
  },
  {
    id: "retoque",
    name: "Retoque / manutenção",
    category: "Retoque",
    durationMinutes: 60,
    priceCents: 15000,
    materialCostCents: 1000,
    bufferMinutes: 10,
    exigeAnamnese: false,
    validadeAnamneseMeses: null,
    recomendaTesteContato: false,
    retouchDays: null,
    variants: [],
    addons: [],
  },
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

export function presetSortOrder(presetId: string): number {
  const index = SERVICE_PRESETS.findIndex((preset) => preset.id === presetId);
  return index < 0 ? 0 : index * 10;
}
