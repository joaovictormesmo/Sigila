import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readServiceRoleKey } from "@/lib/account/deletion";

/**
 * Cliente com a service role. Só Route Handlers no servidor.
 * O aviso de reserva e a exclusão da conta usam este mesmo cliente.
 * Não importe isto num componente. A chave não pode ir para o navegador.
 */
export function createSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = readServiceRoleKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) return null;
  if (url.includes("SEU-PROJETO")) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
