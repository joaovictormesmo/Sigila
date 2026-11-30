import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { TERMS_VERSION } from "@/lib/constants";
import { supabaseEnv } from "@/lib/supabase/env";

function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/painel";
  return value;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const consent = url.searchParams.get("consent") === "1";
  if (!code) return NextResponse.redirect(new URL("/entrar", url.origin));

  const env = supabaseEnv();
  if (!env) return NextResponse.redirect(new URL("/entrar", url.origin));

  const cookieStore = await cookies();
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });

  const exchanged = await supabase.auth.exchangeCodeForSession(code);
  if (exchanged.error) return NextResponse.redirect(new URL("/entrar", url.origin));

  if (consent) {
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (user) {
      const meta = user.user_metadata ?? {};
      const name = typeof meta.full_name === "string" && meta.full_name ? meta.full_name : typeof meta.name === "string" ? meta.name : "";
      await supabase
        .from("profiles")
        .update({
          lgpd_consent_at: new Date().toISOString(),
          terms_version: TERMS_VERSION,
          ...(name ? { full_name: name } : {}),
        })
        .eq("id", user.id);
    }
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
