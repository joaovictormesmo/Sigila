/**
 * Assinatura da cliente. O traço vira um caminho SVG curto.
 * Enquanto a ficha está pendente, este objeto fica na fila.
 * No cofre, entra dentro do ciphertext e a fila é apagada.
 */

export type ClientSignature = {
  signerName: string;
  signedAt: string;
  path: string;
  width: number;
  height: number;
};

export type SignatureDraft = {
  path: string;
  width: number;
  height: number;
};

const NAME_MAX = 80;
const PATH_MAX = 12000;
const PATH_PATTERN = /^(?:M[0-9]{1,4} [0-9]{1,4}(?:L[0-9]{1,4} [0-9]{1,4})+)+$/;

export type SignatureResult =
  | { ok: true; value: ClientSignature; serviceSlug: string }
  | { ok: false; error: string };

function clipName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
}

export function samePersonName(left: string, right: string): boolean {
  const normalize = (value: string) => value.replace(/\s+/g, " ").trim().toLocaleLowerCase("pt-BR");
  return normalize(left).length >= 2 && normalize(left) === normalize(right);
}

export function strokesToPath(strokes: ReadonlyArray<ReadonlyArray<{ x: number; y: number }>>): string {
  let path = "";
  for (const stroke of strokes) {
    if (stroke.length === 0) continue;
    const [first, ...rest] = stroke;
    if (!first) continue;
    const points = rest.length > 0 ? rest : [first];
    path += `M${Math.round(first.x)} ${Math.round(first.y)}`;
    for (const point of points) {
      path += `L${Math.round(point.x)} ${Math.round(point.y)}`;
      if (path.length > PATH_MAX) return path.slice(0, PATH_MAX);
    }
  }
  return path;
}

export function asSignature(value: unknown): { signature: ClientSignature; serviceSlug: string } | null {
  const parsed = sanitizeSignature(value);
  if (!parsed.ok) return null;
  return { signature: parsed.value, serviceSlug: parsed.serviceSlug };
}

export function sanitizeSignature(value: unknown, expectedName?: string): SignatureResult {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : null;
  if (!source) return { ok: false, error: "Falta a assinatura da cliente." };

  const signerName = clipName(source.signerName);
  const signedAt = typeof source.signedAt === "string" ? source.signedAt.trim() : "";
  const path = typeof source.path === "string" ? source.path.trim() : "";
  const width = Number(source.width);
  const height = Number(source.height);
  const stamped = Date.parse(signedAt);

  if (signerName.length < 2) return { ok: false, error: "Confirme o nome completo de quem assina." };
  if (expectedName && !samePersonName(signerName, expectedName)) {
    return { ok: false, error: "O nome da assinatura precisa ser o mesmo nome completo." };
  }
  if (!Number.isFinite(stamped) || signedAt.length > 40) {
    return { ok: false, error: "A data da assinatura não fechou. Tente de novo." };
  }
  const year = new Date(stamped).getUTCFullYear();
  if (year < 2000 || year > 2100) {
    return { ok: false, error: "A data da assinatura não fechou. Tente de novo." };
  }
  if (!PATH_PATTERN.test(path) || path.length > PATH_MAX) {
    return { ok: false, error: "Assine no quadro antes de enviar." };
  }
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 4000 || height > 4000) {
    return { ok: false, error: "Assine no quadro antes de enviar." };
  }

  const slug = typeof source.serviceSlug === "string" ? source.serviceSlug.trim() : "";
  const serviceSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 60 ? slug : "";

  return {
    ok: true,
    serviceSlug,
    value: { signerName, signedAt, path, width, height },
  };
}
