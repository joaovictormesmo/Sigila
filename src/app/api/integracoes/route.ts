import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

/** Diz só se a variável existe. Nunca devolve o segredo. */
export async function GET() {
  const supabase = await createSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });
  }
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return NextResponse.json({ error: "Entre na sua conta." }, { status: 401 });
  }

  return NextResponse.json({
    whatsappCloud: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    asaas: Boolean(process.env.ASAAS_API_KEY),
    mercadopago: Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN),
    resend: Boolean(process.env.RESEND_API_KEY),
  });
}
