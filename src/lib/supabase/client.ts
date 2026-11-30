import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * Cliente do navegador. A sessão fica em cookie para o proxy conseguir
 * renovar o token. Não chame isto durante a renderização do servidor:
 * use dentro de useEffect ou de um clique.
 */
export function createClient(): SupabaseClient | null {
  const env = supabaseEnv();
  if (!env) return null;
  return createBrowserClient(env.url, env.anonKey);
}
