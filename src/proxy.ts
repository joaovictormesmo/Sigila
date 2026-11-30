import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isProtectedPath } from "@/lib/routes";
import { supabaseEnv } from "@/lib/supabase/env";

/**
 * No Next.js 16 o antigo middleware.ts se chama proxy.ts.
 * Aqui só renovamos o cookie de sessão e fazemos um desvio otimista.
 * Quem manda de verdade é o RLS no Postgres: mesmo que este arquivo falhe,
 * uma pessoa não lê a ficha de outra.
 */
export async function proxy(request: NextRequest) {
  const env = supabaseEnv();
  if (!env) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // getUser() confere o token com o Supabase. getSession() só leria o cookie.
  const { data } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;
  const loggedIn = Boolean(data.user);

  if (!loggedIn && isProtectedPath(pathname)) {
    return redirectKeepingCookies(request, "/entrar", response);
  }
  if (loggedIn && (pathname === "/entrar" || pathname === "/cadastro")) {
    return redirectKeepingCookies(request, "/painel", response);
  }
  return response;
}

function redirectKeepingCookies(request: NextRequest, pathname: string, session: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  const redirect = NextResponse.redirect(url);
  const setCookies = session.headers.getSetCookie?.() ?? [];
  for (const cookie of setCookies) {
    redirect.headers.append("set-cookie", cookie);
  }
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
