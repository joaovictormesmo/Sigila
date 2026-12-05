import { NextResponse } from "next/server";
import { deleteAccount, readServiceRoleKey } from "@/lib/account/deletion";
import { createAccountPurge } from "@/lib/account/purge";
import { supabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Apaga a conta de quem está logado. A service role fica neste processo:
 * a resposta só devolve ok ou uma frase em português.
 */
export async function POST(request: Request) {
  const session = await createSupabaseServer();
  if (!session) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });
  }

  const { data, error: authError } = await session.auth.getUser();
  if (authError || !data.user) {
    return NextResponse.json({ error: "Entre na sua conta para apagá-la." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { confirmation?: unknown } | null;
  const confirmation = typeof body?.confirmation === "string" ? body.confirmation : "";
  const env = supabaseEnv();
  const serviceRoleKey = readServiceRoleKey(process.env.SUPABASE_SERVICE_ROLE_KEY);

  const result = await deleteAccount({
    userId: data.user.id,
    confirmation,
    serviceRoleKey,
    purge: env && serviceRoleKey ? createAccountPurge(env.url, serviceRoleKey) : undefined,
    log: (message) => {
      console.error(message);
    },
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
