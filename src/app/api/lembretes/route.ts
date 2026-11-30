import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sendWhatsAppReminder } from "@/lib/whatsapp/sender";

/**
 * Envia (ou prepara) um lembrete. A profissional já decifrou o telefone
 * no navegador. Sem token da Cloud API, devolvemos só o link wa.me.
 */
export async function POST(request: Request) {
  const supabase = await createSupabaseServer();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase não configurado." }, { status: 500 });
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return NextResponse.json({ error: "Entre na sua conta para enviar o lembrete." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    appointmentId?: string;
    phone?: string;
    message?: string;
  } | null;

  const appointmentId = body?.appointmentId ?? "";
  const phone = body?.phone ?? "";
  const message = body?.message?.trim() ?? "";
  const digits = phone.replace(/\D/g, "");
  if (!/^[0-9a-f-]{36}$/i.test(appointmentId) || digits.length < 10 || digits.length > 15) {
    return NextResponse.json({ error: "Dados do lembrete inválidos." }, { status: 400 });
  }
  if (message.length < 1 || message.length > 500) {
    return NextResponse.json({ error: "A mensagem precisa ter até 500 caracteres." }, { status: 400 });
  }

  const owned = await supabase
    .from("appointments")
    .select("id")
    .eq("id", appointmentId)
    .eq("professional_id", auth.user.id)
    .maybeSingle();
  if (owned.error || !owned.data) {
    return NextResponse.json({ error: "Atendimento não encontrado." }, { status: 404 });
  }

  const result = await sendWhatsAppReminder({ toPhone: digits, body: message });
  const saved = await supabase.from("reminders").insert({
    professional_id: auth.user.id,
    appointment_id: appointmentId,
    status: result.status,
    provider: result.provider,
  });
  if (saved.error) {
    return NextResponse.json({ error: saved.error.message }, { status: 400 });
  }

  return NextResponse.json({
    provider: result.provider,
    status: result.status,
    waLink: result.waLink,
    detail: result.detail ?? null,
  });
}
