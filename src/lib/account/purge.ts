import type { SupabaseClient } from "@supabase/supabase-js";
import type { AccountPurge } from "@/lib/account/deletion";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

const BUCKET = "fichas";
const PAGE = 100;
const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type StorageEntry = { name: string; id: string | null };

/**
 * Usa o cliente admin compartilhado. A service role não vai para cookie nem para o navegador.
 * Apagar o login cascateia o perfil (avisos), os atendimentos (primeiro nome) e
 * booking_email_notices.
 */
export function createAccountPurge(): AccountPurge | null {
  const admin = createSupabaseAdmin();
  if (!admin) return null;
  return {
    removeStorage: (userId) => removeUserStorage(admin, userId),
    deleteAuthUser: async (userId) => {
      try {
        const { error } = await admin.auth.admin.deleteUser(userId, false);
        return { error: error ? error.message : null };
      } catch (caught) {
        return { error: caught instanceof Error ? caught.message : "falha ao apagar o login" };
      }
    },
  };
}

export async function removeUserStorage(
  admin: SupabaseClient,
  userId: string,
): Promise<{ error: string | null }> {
  if (!USER_ID.test(userId)) return { error: "usuario_invalido" };
  try {
    const rpc = await admin.rpc("purge_user_storage", { target: userId });
    if (!rpc.error) return { error: null };
    const apiError = await removeStorageViaApi(admin, userId);
    if (!apiError) return { error: null };
    return { error: apiError };
  } catch (caught) {
    return { error: caught instanceof Error ? caught.message : "falha ao apagar fotos" };
  }
}

async function removeStorageViaApi(admin: SupabaseClient, userId: string): Promise<string | null> {
  const paths: string[] = [];
  const listed = await collectPaths(admin, userId, userId, paths, 0);
  if (listed) return listed;
  for (let index = 0; index < paths.length; index += PAGE) {
    const chunk = paths.slice(index, index + PAGE);
    const removed = await admin.storage.from(BUCKET).remove(chunk);
    if (removed.error) return removed.error.message;
  }
  return null;
}

async function collectPaths(
  admin: SupabaseClient,
  folder: string,
  root: string,
  paths: string[],
  depth: number,
): Promise<string | null> {
  if (depth > 6) return "pasta_profunda";
  let offset = 0;
  for (;;) {
    const listed = await admin.storage.from(BUCKET).list(folder, {
      limit: PAGE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (listed.error) {
      if (depth === 0 && /bucket not found/i.test(listed.error.message)) return null;
      return listed.error.message;
    }
    const entries = (listed.data ?? []) as StorageEntry[];
    for (const entry of entries) {
      if (!entry.name || entry.name.includes("/") || entry.name === "." || entry.name === "..") continue;
      const path = `${folder}/${entry.name}`;
      if (!path.startsWith(`${root}/`)) continue;
      if (entry.id == null) {
        const nested = await collectPaths(admin, path, root, paths, depth + 1);
        if (nested) return nested;
      } else {
        paths.push(path);
      }
    }
    if (entries.length < PAGE) break;
    offset += entries.length;
    if (offset > 20_000) return "muitas_fotos";
  }
  return null;
}
