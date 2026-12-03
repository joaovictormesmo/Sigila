/**
 * Teste de contato. Só existe dentro do ciphertext da ficha.
 */

import { addMonthsIso, DEFAULT_PATCH_VALIDITY_MONTHS } from "@/lib/clinical";

export const PATCH_RESULTS = ["aprovado", "reacao"] as const;
export type PatchResult = (typeof PATCH_RESULTS)[number];

export type PatchTest = {
  id: string;
  material: string;
  performedOn: string;
  result: PatchResult;
  validityMonths: number;
  note: string;
};

export type PatchTestStatus =
  | { kind: "nenhum" }
  | { kind: "reacao"; test: PatchTest }
  | { kind: "valido"; test: PatchTest; validUntil: string }
  | { kind: "vencido"; test: PatchTest; validUntil: string };

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function clip(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export function asPatchTest(value: unknown): PatchTest | null {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  if (!source) return null;
  const material = clip(source.material, 80);
  const performedOn = typeof source.performedOn === "string" ? source.performedOn : "";
  const result = source.result === "aprovado" || source.result === "reacao" ? source.result : null;
  const months = Number(source.validityMonths);
  const id = typeof source.id === "string" && source.id.trim() ? source.id.trim().slice(0, 80) : "";
  if (!id || material.length < 2 || !DATE_PATTERN.test(performedOn) || !result) return null;
  const validityMonths = Number.isInteger(months) && months >= 1 && months <= 36 ? months : DEFAULT_PATCH_VALIDITY_MONTHS;
  return {
    id,
    material,
    performedOn,
    result,
    validityMonths,
    note: clip(source.note, 200),
  };
}

export function asPatchTests(value: unknown): PatchTest[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const test = asPatchTest(item);
    return test ? [test] : [];
  });
}

export function patchTestStatus(tests: readonly PatchTest[], today: string): PatchTestStatus {
  const sorted = [...tests].sort((a, b) => a.performedOn.localeCompare(b.performedOn) || a.id.localeCompare(b.id));
  const latest = sorted[sorted.length - 1];
  if (!latest) return { kind: "nenhum" };
  if (latest.result === "reacao") return { kind: "reacao", test: latest };
  const validUntil = addMonthsIso(latest.performedOn, latest.validityMonths);
  if (today <= validUntil) return { kind: "valido", test: latest, validUntil };
  return { kind: "vencido", test: latest, validUntil };
}

export function patchTestBadge(status: PatchTestStatus): string | null {
  if (status.kind === "valido") return `Válido até ${formatShortDate(status.validUntil)}`;
  if (status.kind === "vencido") return "Vencido";
  if (status.kind === "reacao") return "Reação registrada";
  return null;
}

export function patchTestAlert(recommends: boolean, status: PatchTestStatus): string | null {
  if (!recommends || status.kind === "valido") return null;
  if (status.kind === "reacao") return "Teste de contato com reação registrada. O horário segue, vale conversar antes.";
  if (status.kind === "vencido") return "O teste de contato deste procedimento está vencido. O horário segue.";
  return "Este procedimento recomenda um teste de contato recente. O horário segue.";
}

export function formatShortDate(date: string): string {
  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return date;
  return `${day}/${month}/${year}`;
}
