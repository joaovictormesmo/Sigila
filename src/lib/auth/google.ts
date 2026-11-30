import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";

export async function signInWithGoogle(consent: boolean) {
  const supabase = createClient();
  if (!supabase) throw new Error(SUPABASE_SETUP_MESSAGE);
  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/painel")}${consent ? "&consent=1" : ""}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  if (error) throw error;
}
