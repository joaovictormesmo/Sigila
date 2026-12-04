import { NextResponse } from "next/server";
import { allowPublicBookingAction, clientAddress } from "@/lib/http/rate-limit";
import {
  parseCancelPayload,
  parsePublicBookingPayload,
  parseReschedulePayload,
  type PublicBookingPayload,
} from "@/lib/booking/public-payload";
import { notifyBookingChange, readManagedStartsAt } from "@/lib/email/dispatch";
import { siteUrl } from "@/lib/site";
import { createSupabaseAnon } from "@/lib/supabase/anon";
import type { SupabaseClient } from "@supabase/supabase-js";

function requestOriginAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const host = request.headers.get("host");
  if (host && originHost === host) return true;
  try {
    return originHost === new URL(siteUrl()).host;
  } catch {
    return false;
  }
}

function guard(request: Request, action: "criar" | "cancelar" | "remarcar"): NextResponse | null {
  if (!requestOriginAllowed(request)) {
    return NextResponse.json({ error: "Pedido recusado." }, { status: 403 });
  }
  if (!allowPublicBookingAction(action, clientAddress(request))) {
    return NextResponse.json({ error: "Muitas tentativas. Espere um pouco e tente de novo." }, { status: 429 });
  }
  return null;
}

function publicErrorMessage(error: unknown): string {
  const raw =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : "Não foi possível concluir o pedido.";
  if (raw.length > 180 || /select |insert |password|stack/i.test(raw)) {
    return "Não foi possível concluir o pedido.";
  }
  return raw;
}

function missingV4(message: string): boolean {
  return /create_public_booking_v4|schema cache|could not find the function/i.test(message);
}

function asBookingResult(value: unknown): { id: string; manage_token: string } | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || typeof row.manage_token !== "string") return null;
  if (!/^[0-9a-f-]{36}$/i.test(row.id) || row.manage_token.length < 20 || row.manage_token.length > 128) return null;
  return { id: row.id, manage_token: row.manage_token };
}

async function createBooking(supabase: SupabaseClient, payload: PublicBookingPayload): Promise<unknown> {
  const items = payload.items.map((item) => ({
    service_id: item.serviceId,
    variant_id: item.variantId,
    addon_ids: item.addonIds,
  }));
  const shared = {
    p_slug: payload.slug,
    p_starts_at: payload.startsAt,
    p_items: items,
    p_contact_ciphertext: payload.ciphertextB64,
    p_contact_iv: payload.ivB64,
    p_contact_wrapped_key: payload.wrappedKeyB64,
    p_phone_hash: payload.phoneHash,
  };
  const v4 = await supabase.rpc("create_public_booking_v4", {
    ...shared,
    p_given_name: payload.givenName,
  });
  if (!v4.error) return v4.data;
  if (!missingV4(v4.error.message)) throw v4.error;
  const v3 = await supabase.rpc("create_public_booking_v3", shared);
  if (v3.error) throw v3.error;
  return v3.data;
}

async function safeNotify(input: Parameters<typeof notifyBookingChange>[0]): Promise<void> {
  try {
    await notifyBookingChange(input);
  } catch {
    console.error("[sigila] aviso de reserva interrompido");
  }
}

export async function handlePublicBooking(request: Request): Promise<NextResponse> {
  const blocked = guard(request, "criar");
  if (blocked) return blocked;
  const payload = parsePublicBookingPayload(await request.json().catch(() => null));
  if (!payload) return NextResponse.json({ error: "Dados da reserva inválidos." }, { status: 400 });
  const supabase = createSupabaseAnon();
  if (!supabase) return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  try {
    const created = asBookingResult(await createBooking(supabase, payload));
    if (!created) return NextResponse.json({ error: "Não foi possível agendar." }, { status: 500 });
    await safeNotify({
      kind: "criada",
      appointmentId: created.id,
      slug: payload.slug,
      requestedGivenName: payload.givenName,
    });
    return NextResponse.json({ id: created.id, manage_token: created.manage_token });
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error) }, { status: 400 });
  }
}

export async function handlePublicCancel(request: Request): Promise<NextResponse> {
  const blocked = guard(request, "cancelar");
  if (blocked) return blocked;
  const payload = parseCancelPayload(await request.json().catch(() => null));
  if (!payload) return NextResponse.json({ error: "Dados da reserva inválidos." }, { status: 400 });
  const supabase = createSupabaseAnon();
  if (!supabase) return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  try {
    const { error } = await supabase.rpc("cancel_public_booking", {
      p_slug: payload.slug,
      p_token: payload.token,
    });
    if (error) throw error;
    await safeNotify({ kind: "cancelada", slug: payload.slug, token: payload.token });
    return NextResponse.json({ status: "cancelado" });
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error) }, { status: 400 });
  }
}

export async function handlePublicReschedule(request: Request): Promise<NextResponse> {
  const blocked = guard(request, "remarcar");
  if (blocked) return blocked;
  const payload = parseReschedulePayload(await request.json().catch(() => null));
  if (!payload) return NextResponse.json({ error: "Dados da reserva inválidos." }, { status: 400 });
  const supabase = createSupabaseAnon();
  if (!supabase) return NextResponse.json({ error: "Supabase não configurado." }, { status: 503 });
  try {
    const previousStartsAt = await readManagedStartsAt(payload.slug, payload.token);
    const { data, error } = await supabase.rpc("reschedule_public_booking", {
      p_slug: payload.slug,
      p_token: payload.token,
      p_starts_at: payload.startsAt,
    });
    if (error) throw error;
    const startsAt =
      data && typeof data === "object" && "starts_at" in data && typeof data.starts_at === "string"
        ? data.starts_at
        : payload.startsAt;
    await safeNotify({
      kind: "remarcada",
      slug: payload.slug,
      token: payload.token,
      startsAt,
      previousStartsAt,
    });
    return NextResponse.json({ starts_at: startsAt });
  } catch (error) {
    return NextResponse.json({ error: publicErrorMessage(error) }, { status: 400 });
  }
}
