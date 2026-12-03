/**
 * Anamnese de estética. Fica dentro do ciphertext da ficha.
 * Fichas antigas não têm este objeto: a leitura preenche em branco e
 * conserva o texto que já estava em notes e o e-mail, se existir.
 */

export const YES_NO_VALUES = ["sim", "nao"] as const;
export type YesNo = "" | (typeof YES_NO_VALUES)[number];

export const SKIN_TYPES = [
  { value: "oleosa", label: "Oleosa" },
  { value: "seca", label: "Seca" },
  { value: "mista", label: "Mista" },
  { value: "normal", label: "Normal" },
] as const;

export type SkinType = (typeof SKIN_TYPES)[number]["value"];

export type Anamnesis = {
  alergias: YesNo;
  alergiasQual: string;
  gestante: YesNo;
  diabetes: YesNo;
  hipertensao: YesNo;
  cicatrizacao: YesNo;
  anticoagulantes: YesNo;
  herpes: YesNo;
  peleSensivel: YesNo;
  procedimentosAnteriores: YesNo;
  procedimentosQual: string;
  tipoPele: SkinType | "";
  consentimento: boolean;
};

export type YesNoKey = {
  [Key in keyof Anamnesis]: Anamnesis[Key] extends YesNo ? Key : never;
}[keyof Anamnesis];

export type AnamnesisQuestion = {
  key: YesNoKey;
  label: string;
  hint?: string;
  detailKey?: "alergiasQual" | "procedimentosQual";
  detailLabel?: string;
};

export const ANAMNESIS_QUESTIONS: readonly AnamnesisQuestion[] = [
  {
    key: "alergias",
    label: "Alergias",
    detailKey: "alergiasQual",
    detailLabel: "Qual?",
  },
  { key: "gestante", label: "Gestante ou lactante" },
  { key: "diabetes", label: "Diabetes" },
  { key: "hipertensao", label: "Hipertensão" },
  {
    key: "cicatrizacao",
    label: "Cicatrização ruim ou queloide",
  },
  {
    key: "anticoagulantes",
    label: "Anticoagulante, ácidos ou Roacutan",
    hint: "Inclui isotretinoína.",
  },
  {
    key: "herpes",
    label: "Herpes labial",
    hint: "Pergunte antes de micro labial.",
  },
  { key: "peleSensivel", label: "Pele sensível ou dermatite" },
  {
    key: "procedimentosAnteriores",
    label: "Procedimento anterior na região",
    detailKey: "procedimentosQual",
    detailLabel: "Qual?",
  },
];

const DETAIL_MAX = 80;

export function emptyAnamnesis(): Anamnesis {
  return {
    alergias: "",
    alergiasQual: "",
    gestante: "",
    diabetes: "",
    hipertensao: "",
    cicatrizacao: "",
    anticoagulantes: "",
    herpes: "",
    peleSensivel: "",
    procedimentosAnteriores: "",
    procedimentosQual: "",
    tipoPele: "",
    consentimento: false,
  };
}

function clip(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export function asYesNo(value: unknown): YesNo {
  return value === "sim" || value === "nao" ? value : "";
}

export function asSkinType(value: unknown): SkinType | "" {
  return SKIN_TYPES.some((item) => item.value === value) ? (value as SkinType) : "";
}

export function asAnamnesis(value: unknown): Anamnesis {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const base = emptyAnamnesis();
  const next: Anamnesis = {
    ...base,
    alergias: asYesNo(source.alergias),
    alergiasQual: clip(source.alergiasQual, DETAIL_MAX),
    gestante: asYesNo(source.gestante),
    diabetes: asYesNo(source.diabetes),
    hipertensao: asYesNo(source.hipertensao),
    cicatrizacao: asYesNo(source.cicatrizacao),
    anticoagulantes: asYesNo(source.anticoagulantes),
    herpes: asYesNo(source.herpes),
    peleSensivel: asYesNo(source.peleSensivel),
    procedimentosAnteriores: asYesNo(source.procedimentosAnteriores),
    procedimentosQual: clip(source.procedimentosQual, DETAIL_MAX),
    tipoPele: asSkinType(source.tipoPele),
    consentimento: source.consentimento === true || source.consentimento === "true",
  };
  if (next.alergias !== "sim") next.alergiasQual = "";
  if (next.procedimentosAnteriores !== "sim") next.procedimentosQual = "";
  return next;
}

export function skinLabel(value: SkinType | ""): string {
  return SKIN_TYPES.find((item) => item.value === value)?.label ?? "";
}

/** Linhas curtas para ler a ficha salva sem reabrir cada pergunta. */
export function anamnesisSummary(value: Anamnesis): string[] {
  const lines: string[] = [];
  for (const question of ANAMNESIS_QUESTIONS) {
    const answer = value[question.key];
    if (answer !== "sim" && answer !== "nao") continue;
    if (answer === "nao") {
      lines.push(`${question.label}: não`);
      continue;
    }
    const detail = question.detailKey ? value[question.detailKey].trim() : "";
    lines.push(detail ? `${question.label}: sim — ${detail}` : `${question.label}: sim`);
  }
  if (value.tipoPele) lines.push(`Tipo de pele: ${skinLabel(value.tipoPele)}`);
  if (value.consentimento) lines.push("Cliente ciente do registro");
  return lines;
}

export function anamnesisAnswered(value: Anamnesis): boolean {
  return anamnesisSummary(value).length > 0;
}
