import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente com a service role. Só Route Handlers no servidor.
 * Não importe isto num componente. A chave não pode ir para o navegador.
 */
export function createSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  if (url.includes("SEU-PROJETO") || key.includes("sua-chave")) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
