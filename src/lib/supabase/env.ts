const PLACEHOLDER_URL = "SEU-PROJETO";
const PLACEHOLDER_KEY = "sua-chave-anon";

export function supabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  if (url.includes(PLACEHOLDER_URL) || anonKey.includes(PLACEHOLDER_KEY)) return null;
  return { url, anonKey };
}

export const SUPABASE_SETUP_MESSAGE =
  "Supabase não configurado. Copie .env.example para .env.local, preencha a URL e a chave anon do seu projeto e rode de novo.";
