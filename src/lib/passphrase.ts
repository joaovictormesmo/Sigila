export type PassphraseStrength = {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
};

/** Medidor local. Não envia a frase e não muda a derivação da chave. */
export function passphraseStrength(value: string): PassphraseStrength {
  const trimmed = value.trim();
  if (trimmed.length < 10) return { score: 0, label: "Curta demais" };
  let score = 1;
  if (trimmed.length >= 16) score += 1;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 4) score += 1;
  const mixed = /[a-z]/.test(trimmed) && /[A-Z]/.test(trimmed);
  const extra = /\d/.test(trimmed) || /[^\da-z]/i.test(trimmed);
  if (mixed || extra) score += 1;
  const capped = Math.min(4, score) as 1 | 2 | 3 | 4;
  const labels = { 1: "Fraca", 2: "Razoável", 3: "Boa", 4: "Forte" } as const;
  return { score: capped, label: labels[capped] };
}
