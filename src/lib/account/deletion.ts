import { isDeletionConfirmed } from "@/lib/account/confirmation";

export const MISSING_SERVICE_ROLE_MESSAGE =
  "Exclusão indisponível: configuração do servidor incompleta";

export const MISSING_SERVICE_ROLE_LOG =
  "[conta] SUPABASE_SERVICE_ROLE_KEY ausente ou inválida. Defina essa variável só no servidor (Vercel), sem o prefixo NEXT_PUBLIC_.";

const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLACEHOLDERS = ["sua-chave", "seu-projeto", "cole-aqui"];

export type AccountPurge = {
  removeStorage: (userId: string) => Promise<{ error: string | null }>;
  deleteAuthUser: (userId: string) => Promise<{ error: string | null }>;
};

export type DeleteAccountResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

/**
 * A service role legada é um JWT com `"role":"service_role"`.
 * A chave nova `sb_secret_…` não é JWT. A anon e a publishable não servem.
 */
export function readServiceRoleKey(raw: string | null | undefined): string | null {
  const key = raw?.trim() ?? "";
  if (key.length < 20) return null;
  const lower = key.toLowerCase();
  if (PLACEHOLDERS.some((mark) => lower.includes(mark))) return null;
  if (lower.startsWith("sb_publishable_")) return null;
  if (key.split(".").length === 3 && jwtRole(key) !== "service_role") return null;
  return key;
}

function jwtRole(token: string): string | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const payload = JSON.parse(decodeBase64Url(part)) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

/**
 * Apaga as fotos e, em seguida, o login. A cascade do banco leva perfil,
 * agenda, fichas, financeiro e o resto. Sem a service role, não tenta.
 */
export async function deleteAccount(input: {
  userId: string;
  confirmation: string;
  serviceRoleKey: string | null;
  purge?: AccountPurge;
  log?: (message: string) => void;
}): Promise<DeleteAccountResult> {
  if (!isDeletionConfirmed(input.confirmation)) {
    return { ok: false, status: 400, error: "Digite EXCLUIR para confirmar." };
  }

  const serviceRoleKey = readServiceRoleKey(input.serviceRoleKey);
  if (!serviceRoleKey) {
    input.log?.(MISSING_SERVICE_ROLE_LOG);
    return { ok: false, status: 503, error: MISSING_SERVICE_ROLE_MESSAGE };
  }

  if (!USER_ID.test(input.userId)) {
    return { ok: false, status: 400, error: "Não foi possível identificar a conta." };
  }

  if (!input.purge) {
    input.log?.("[conta] cliente da service role não foi criado.");
    return { ok: false, status: 503, error: MISSING_SERVICE_ROLE_MESSAGE };
  }

  const storage = await input.purge.removeStorage(input.userId);
  if (storage.error) {
    input.log?.(`[conta] falha ao apagar fotos de ${input.userId}: ${storage.error}`);
    return {
      ok: false,
      status: 500,
      error: "Não foi possível apagar as fotos da conta. A conta não foi removida.",
    };
  }

  const auth = await input.purge.deleteAuthUser(input.userId);
  if (auth.error) {
    input.log?.(`[conta] falha ao apagar o login ${input.userId}: ${auth.error}`);
    return { ok: false, status: 500, error: "Não foi possível apagar o login. Tente de novo." };
  }

  return { ok: true };
}
