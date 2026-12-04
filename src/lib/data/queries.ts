import type { SupabaseClient } from "@supabase/supabase-js";
import type { PaymentMethod } from "@/lib/constants";
import { manualCharge } from "@/lib/payments/gateway";
import { presetSortOrder, type ServicePreset } from "@/lib/services/presets";

function unwrap<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw result.error;
  return result.data;
}

export async function listServices(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase
      .from("services")
      .select("*")
      .eq("professional_id", userId)
      .order("sort_order")
      .order("name"),
  );
}

export async function listServiceVariants(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase
      .from("service_variants")
      .select("*")
      .eq("professional_id", userId)
      .order("sort_order"),
  );
}

export async function listServiceAddons(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase
      .from("service_addons")
      .select("*")
      .eq("professional_id", userId)
      .order("sort_order"),
  );
}

export async function listAppointmentItems(supabase: SupabaseClient, appointmentIds: string[]) {
  if (appointmentIds.length === 0) return [];
  return unwrap(
    await supabase
      .from("appointment_items")
      .select("*")
      .in("appointment_id", appointmentIds)
      .order("sort_order"),
  );
}

export async function saveService(
  supabase: SupabaseClient,
  input: {
    id?: string;
    professionalId: string;
    name: string;
    durationMinutes: number;
    priceCents: number;
    materialCostCents: number;
    active: boolean;
    category?: string;
    bufferMinutes?: number;
    publicSlug?: string | null;
    sortOrder?: number;
    exigeAnamnese?: boolean;
    validadeAnamneseMeses?: number | null;
    recomendaTesteContato?: boolean;
    diasRetoque?: number | null;
  },
) {
  const payload = {
    professional_id: input.professionalId,
    name: input.name,
    duration_minutes: input.durationMinutes,
    price_cents: input.priceCents,
    material_cost_cents: input.materialCostCents,
    active: input.active,
    ...(input.category !== undefined ? { category: input.category } : {}),
    ...(input.bufferMinutes !== undefined ? { buffer_minutes: input.bufferMinutes } : {}),
    ...(input.publicSlug !== undefined ? { public_slug: input.publicSlug } : {}),
    ...(input.sortOrder !== undefined ? { sort_order: input.sortOrder } : {}),
    ...(input.exigeAnamnese !== undefined ? { exige_anamnese: input.exigeAnamnese } : {}),
    ...(input.validadeAnamneseMeses !== undefined ? { validade_anamnese_meses: input.validadeAnamneseMeses } : {}),
    ...(input.recomendaTesteContato !== undefined ? { recomenda_teste_contato: input.recomendaTesteContato } : {}),
    ...(input.diasRetoque !== undefined ? { dias_retoque: input.diasRetoque } : {}),
  };
  if (input.id) {
    return unwrap(
      await supabase.from("services").update(payload).eq("id", input.id).select("*").single(),
    );
  }
  return unwrap(await supabase.from("services").insert(payload).select("*").single());
}

export async function deleteService(supabase: SupabaseClient, id: string) {
  unwrap(await supabase.from("services").delete().eq("id", id).select("id"));
}

export async function listClients(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase
      .from("clients")
      .select("*")
      .eq("professional_id", userId)
      .order("created_at", { ascending: false }),
  );
}

export async function insertClient(
  supabase: SupabaseClient,
  input: {
    professionalId: string;
    ciphertextB64: string;
    ivB64: string;
    isExample?: boolean;
  },
) {
  return unwrap(
    await supabase
      .from("clients")
      .insert({
        professional_id: input.professionalId,
        ciphertext: input.ciphertextB64,
        iv: input.ivB64,
        is_example: input.isExample ?? false,
      })
      .select("*")
      .single(),
  );
}

export async function updateClientCipher(
  supabase: SupabaseClient,
  id: string,
  ciphertextB64: string,
  ivB64: string,
) {
  return unwrap(
    await supabase
      .from("clients")
      .update({ ciphertext: ciphertextB64, iv: ivB64 })
      .eq("id", id)
      .select("*")
      .single(),
  );
}

export async function deleteClient(supabase: SupabaseClient, id: string) {
  unwrap(await supabase.from("clients").delete().eq("id", id).select("id"));
}

export async function listPhotos(supabase: SupabaseClient, clientId: string) {
  return unwrap(
    await supabase
      .from("client_photos")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
  );
}

export async function insertPhoto(supabase: SupabaseClient, input: {
  id: string;
  professionalId: string;
  clientId: string;
  storagePath: string;
  ivB64: string;
  metaCiphertextB64: string;
  metaIvB64: string;
}) {
  return unwrap(
    await supabase
      .from("client_photos")
      .insert({
        id: input.id,
        professional_id: input.professionalId,
        client_id: input.clientId,
        storage_path: input.storagePath,
        iv: input.ivB64,
        meta_ciphertext: input.metaCiphertextB64,
        meta_iv: input.metaIvB64,
      })
      .select("*")
      .single(),
  );
}

export async function deletePhoto(supabase: SupabaseClient, id: string, storagePath: string) {
  const removed = await supabase.storage.from("fichas").remove([storagePath]);
  if (removed.error) throw removed.error;
  unwrap(await supabase.from("client_photos").delete().eq("id", id).select("id"));
}

export async function listAppointments(
  supabase: SupabaseClient,
  userId: string,
  startIso?: string,
  endIso?: string,
) {
  let query = supabase
    .from("appointments")
    .select("*")
    .eq("professional_id", userId)
    .order("starts_at");
  if (startIso) query = query.gte("starts_at", startIso);
  if (endIso) query = query.lt("starts_at", endIso);
  return unwrap(await query);
}

export async function createAppointment(
  supabase: SupabaseClient,
  input: {
    professionalId: string;
    clientId: string | null;
    serviceId: string;
    startsAt: string;
    endsAt: string;
    priceCents: number;
    materialCostCents: number;
    contactCipher: { ciphertextB64: string; ivB64: string } | null;
    notesCipher: { ciphertextB64: string; ivB64: string } | null;
    isExample?: boolean;
    status?: string;
    bufferMinutes?: number;
  },
) {
  const appointment = unwrap(
    await supabase
      .from("appointments")
      .insert({
        professional_id: input.professionalId,
        client_id: input.clientId,
        service_id: input.serviceId,
        starts_at: input.startsAt,
        ends_at: input.endsAt,
        status: input.status ?? "agendado",
        price_cents: input.priceCents,
        material_cost_cents: input.materialCostCents,
        contact_scheme: input.contactCipher ? "aes" : null,
        contact_ciphertext: input.contactCipher?.ciphertextB64 ?? null,
        contact_iv: input.contactCipher?.ivB64 ?? null,
        notes_ciphertext: input.notesCipher?.ciphertextB64 ?? null,
        notes_iv: input.notesCipher?.ivB64 ?? null,
        is_example: input.isExample ?? false,
        ...(input.bufferMinutes !== undefined ? { buffer_minutes: input.bufferMinutes } : {}),
      })
      .select("*")
      .single(),
  );

  const payment = await supabase.from("payments").insert({
    professional_id: input.professionalId,
    appointment_id: appointment.id,
    amount_cents: input.priceCents,
    status: "pendente",
    gateway: "manual",
    is_example: input.isExample ?? false,
  });
  if (payment.error) {
    await supabase.from("appointments").delete().eq("id", appointment.id);
    throw payment.error;
  }
  return appointment;
}

export async function updateAppointment(
  supabase: SupabaseClient,
  id: string,
  patch: Record<string, unknown>,
) {
  return unwrap(
    await supabase.from("appointments").update(patch).eq("id", id).select("*").single(),
  );
}

export async function cancelAppointment(supabase: SupabaseClient, appointmentId: string) {
  unwrap(
    await supabase
      .from("appointments")
      .update({ status: "cancelado" })
      .eq("id", appointmentId)
      .select("id"),
  );
  await supabase
    .from("payments")
    .update({ status: "cancelado" })
    .eq("appointment_id", appointmentId)
    .eq("status", "pendente");
}

export async function listPayments(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase
      .from("payments")
      .select("*")
      .eq("professional_id", userId)
      .order("created_at", { ascending: false }),
  );
}

/** Passa pelo gateway manual. Pix/cartão/dinheiro viram "pago"; fiado continua pendente. */
export async function applyPaymentMethod(
  supabase: SupabaseClient,
  payment: { id: string; amount_cents: number },
  method: PaymentMethod,
) {
  const result = manualCharge({
    amountCents: payment.amount_cents,
    description: "Atendimento",
    method,
    externalReference: payment.id,
  });
  if (result.status === "nao_configurado") {
    throw new Error(result.message);
  }
  unwrap(
    await supabase
      .from("payments")
      .update({
        method,
        status: result.status,
        paid_at: result.status === "pago" ? new Date().toISOString() : null,
        gateway: result.gateway,
        gateway_ref: result.gatewayRef,
      })
      .eq("id", payment.id)
      .select("id"),
  );
  return result;
}

export async function listProLabore(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase
      .from("pro_labore")
      .select("*")
      .eq("professional_id", userId)
      .order("transferred_on", { ascending: false }),
  );
}

export async function insertProLabore(
  supabase: SupabaseClient,
  input: { professionalId: string; amountCents: number; transferredOn: string; note: string; isExample?: boolean },
) {
  return unwrap(
    await supabase
      .from("pro_labore")
      .insert({
        professional_id: input.professionalId,
        amount_cents: input.amountCents,
        transferred_on: input.transferredOn,
        note: input.note || null,
        is_example: input.isExample ?? false,
      })
      .select("*")
      .single(),
  );
}

export async function deleteById(supabase: SupabaseClient, table: string, id: string) {
  unwrap(await supabase.from(table).delete().eq("id", id).select("id"));
}

export async function listExpenses(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase
      .from("personal_expenses")
      .select("*")
      .eq("professional_id", userId)
      .order("due_on", { ascending: false }),
  );
}

export async function insertExpense(
  supabase: SupabaseClient,
  input: {
    professionalId: string;
    description: string;
    category: string;
    amountCents: number;
    dueOn: string;
    isExample?: boolean;
  },
) {
  return unwrap(
    await supabase
      .from("personal_expenses")
      .insert({
        professional_id: input.professionalId,
        description: input.description,
        category: input.category,
        amount_cents: input.amountCents,
        due_on: input.dueOn,
        is_example: input.isExample ?? false,
      })
      .select("*")
      .single(),
  );
}

export async function setExpensePaid(
  supabase: SupabaseClient,
  id: string,
  paid: boolean,
  paidOn: string | null,
) {
  unwrap(
    await supabase
      .from("personal_expenses")
      .update({ paid, paid_on: paid ? paidOn : null })
      .eq("id", id)
      .select("id"),
  );
}

export async function listGoals(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase.from("personal_goals").select("*").eq("professional_id", userId),
  );
}

export async function upsertGoal(
  supabase: SupabaseClient,
  input: {
    professionalId: string;
    month: string;
    label: string;
    targetCents: number;
    isExample?: boolean;
  },
) {
  return unwrap(
    await supabase
      .from("personal_goals")
      .upsert(
        {
          professional_id: input.professionalId,
          month: input.month,
          label: input.label,
          target_cents: input.targetCents,
          is_example: input.isExample ?? false,
        },
        { onConflict: "professional_id,month,label" },
      )
      .select("*")
      .single(),
  );
}

export async function bookPublic(
  supabase: SupabaseClient,
  input: {
    slug: string;
    serviceId: string;
    startsAt: string;
    ciphertextB64: string;
    ivB64: string;
    wrappedKeyB64: string;
  },
) {
  return unwrap(
    await supabase.rpc("create_public_booking", {
      p_slug: input.slug,
      p_service_id: input.serviceId,
      p_starts_at: input.startsAt,
      p_contact_ciphertext: input.ciphertextB64,
      p_contact_iv: input.ivB64,
      p_contact_wrapped_key: input.wrappedKeyB64,
    }),
  );
}

export async function fetchPublicProfessional(supabase: SupabaseClient, slug: string) {
  return unwrap(await supabase.rpc("get_public_professional", { p_slug: slug }));
}

/** A página pública agora passa por /api/reservas, que chama a v4 e manda o aviso. */
export async function bookPublicVisit(
  supabase: SupabaseClient,
  input: {
    slug: string;
    startsAt: string;
    items: Array<{ serviceId: string; variantId: string | null; addonIds: string[] }>;
    ciphertextB64: string;
    ivB64: string;
    wrappedKeyB64: string;
    phoneHash: string;
  },
) {
  return unwrap(
    await supabase.rpc("create_public_booking_v3", {
      p_slug: input.slug,
      p_starts_at: input.startsAt,
      p_items: input.items.map((item) => ({
        service_id: item.serviceId,
        variant_id: item.variantId,
        addon_ids: item.addonIds,
      })),
      p_contact_ciphertext: input.ciphertextB64,
      p_contact_iv: input.ivB64,
      p_contact_wrapped_key: input.wrappedKeyB64,
      p_phone_hash: input.phoneHash,
    }),
  ) as { id: string; manage_token: string };
}

export async function publicBookingOpen(supabase: SupabaseClient, slug: string, phoneHash: string) {
  return unwrap(
    await supabase.rpc("public_booking_open", { p_slug: slug, p_phone_hash: phoneHash }),
  ) as boolean;
}

export async function checkoutAppointment(
  supabase: SupabaseClient,
  appointmentId: string,
  lines: Array<{ amountCents: number; method: string; status: string; note: string | null }>,
) {
  unwrap(
    await supabase.rpc("checkout_appointment", {
      p_appointment_id: appointmentId,
      p_lines: lines.map((line) => ({
        amount_cents: line.amountCents,
        method: line.method,
        status: line.status,
        note: line.note,
      })),
    }),
  );
}

export async function markNoShow(supabase: SupabaseClient, appointmentId: string) {
  unwrap(await supabase.rpc("mark_appointment_no_show", { p_appointment_id: appointmentId }));
}

export async function listBookingBlocks(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase.from("booking_blocks").select("id, phone_hash").eq("professional_id", userId),
  ) as Array<{ id: string; phone_hash: string }>;
}

export async function blockOnlineBooking(supabase: SupabaseClient, userId: string, phoneHash: string) {
  return unwrap(
    await supabase
      .from("booking_blocks")
      .upsert(
        { professional_id: userId, phone_hash: phoneHash },
        { onConflict: "professional_id,phone_hash" },
      )
      .select("id, phone_hash")
      .single(),
  ) as { id: string; phone_hash: string };
}

export async function unblockOnlineBooking(supabase: SupabaseClient, id: string) {
  unwrap(await supabase.from("booking_blocks").delete().eq("id", id).select("id"));
}

export async function listRetouchNudges(supabase: SupabaseClient, userId: string) {
  return unwrap(
    await supabase.from("retouch_nudges").select("appointment_id, status").eq("professional_id", userId),
  ) as Array<{ appointment_id: string; status: "enviado" | "dispensado" }>;
}

export async function saveRetouchNudge(
  supabase: SupabaseClient,
  userId: string,
  appointmentId: string,
  status: "enviado" | "dispensado",
) {
  unwrap(
    await supabase.from("retouch_nudges").upsert(
      {
        professional_id: userId,
        appointment_id: appointmentId,
        status,
      },
      { onConflict: "professional_id,appointment_id" },
    ),
  );
}

export async function fetchManagedBooking(supabase: SupabaseClient, slug: string, token: string) {
  return unwrap(await supabase.rpc("get_public_booking_manage", { p_slug: slug, p_token: token }));
}

export async function cancelManagedBooking(supabase: SupabaseClient, slug: string, token: string) {
  return unwrap(await supabase.rpc("cancel_public_booking", { p_slug: slug, p_token: token }));
}

export async function rescheduleManagedBooking(
  supabase: SupabaseClient,
  slug: string,
  token: string,
  startsAt: string,
) {
  return unwrap(
    await supabase.rpc("reschedule_public_booking", {
      p_slug: slug,
      p_token: token,
      p_starts_at: startsAt,
    }),
  );
}

export async function insertServicePresets(
  supabase: SupabaseClient,
  professionalId: string,
  presets: readonly ServicePreset[],
) {
  if (presets.length === 0) return [];
  const inserted = unwrap(
    await supabase
      .from("services")
      .insert(
        presets.map((preset) => ({
          professional_id: professionalId,
          name: preset.name,
          duration_minutes: preset.durationMinutes,
          price_cents: preset.priceCents,
          material_cost_cents: preset.materialCostCents,
          active: true,
          category: preset.category,
          buffer_minutes: preset.bufferMinutes,
          public_slug: preset.id,
          sort_order: presetSortOrder(preset.id),
          exige_anamnese: preset.exigeAnamnese,
          validade_anamnese_meses: preset.validadeAnamneseMeses,
          recomenda_teste_contato: preset.recomendaTesteContato,
          dias_retoque: preset.retouchDays,
        })),
      )
      .select("*"),
  ) as Array<{ id: string; name: string }>;

  const variants = presets.flatMap((preset) => {
    const row = inserted.find((item) => item.name === preset.name);
    if (!row) return [];
    return preset.variants.map((variant, index) => ({
      professional_id: professionalId,
      service_id: row.id,
      name: variant.name,
      price_cents: variant.priceCents,
      duration_minutes: variant.durationMinutes,
      sort_order: index,
      active: true,
    }));
  });
  const addons = presets.flatMap((preset) => {
    const row = inserted.find((item) => item.name === preset.name);
    if (!row) return [];
    return preset.addons.map((addon, index) => ({
      professional_id: professionalId,
      service_id: row.id,
      name: addon.name,
      price_cents: addon.priceCents,
      extra_minutes: addon.extraMinutes,
      sort_order: index,
      active: true,
    }));
  });
  if (variants.length > 0) {
    const saved = await supabase.from("service_variants").insert(variants);
    if (saved.error) throw saved.error;
  }
  if (addons.length > 0) {
    const saved = await supabase.from("service_addons").insert(addons);
    if (saved.error) throw saved.error;
  }
  return inserted;
}

export async function replaceServiceOptions(
  supabase: SupabaseClient,
  input: {
    professionalId: string;
    serviceId: string;
    variants: Array<{ name: string; priceCents: number; durationMinutes: number }>;
    addons: Array<{ name: string; priceCents: number; extraMinutes: number }>;
  },
) {
  const removedVariants = await supabase.from("service_variants").delete().eq("service_id", input.serviceId);
  if (removedVariants.error) throw removedVariants.error;
  const removedAddons = await supabase.from("service_addons").delete().eq("service_id", input.serviceId);
  if (removedAddons.error) throw removedAddons.error;
  if (input.variants.length > 0) {
    const saved = await supabase.from("service_variants").insert(
      input.variants.map((variant, index) => ({
        professional_id: input.professionalId,
        service_id: input.serviceId,
        name: variant.name,
        price_cents: variant.priceCents,
        duration_minutes: variant.durationMinutes,
        sort_order: index,
        active: true,
      })),
    );
    if (saved.error) throw saved.error;
  }
  if (input.addons.length > 0) {
    const saved = await supabase.from("service_addons").insert(
      input.addons.map((addon, index) => ({
        professional_id: input.professionalId,
        service_id: input.serviceId,
        name: addon.name,
        price_cents: addon.priceCents,
        extra_minutes: addon.extraMinutes,
        sort_order: index,
        active: true,
      })),
    );
    if (saved.error) throw saved.error;
  }
}

export async function updateServiceOrder(
  supabase: SupabaseClient,
  updates: Array<{ id: string; sortOrder: number }>,
) {
  for (const update of updates) {
    const saved = await supabase.from("services").update({ sort_order: update.sortOrder }).eq("id", update.id);
    if (saved.error) throw saved.error;
  }
}

export async function listPendingIntakes(supabase: SupabaseClient, userId: string) {
  const withSignature = await supabase
    .from("pending_intakes")
    .select("id, name, phone, notes, anamnesis, signature, created_at, expires_at")
    .eq("professional_id", userId)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (withSignature.error && /signature|schema cache|does not exist/i.test(withSignature.error.message)) {
    return unwrap(
      await supabase
        .from("pending_intakes")
        .select("id, name, phone, notes, anamnesis, created_at, expires_at")
        .eq("professional_id", userId)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }),
    );
  }
  return unwrap(withSignature);
}

export async function deletePendingIntake(supabase: SupabaseClient, id: string) {
  unwrap(await supabase.from("pending_intakes").delete().eq("id", id).select("id"));
}

export async function fetchPublicIntakeStudio(supabase: SupabaseClient, slug: string) {
  return unwrap(await supabase.rpc("get_public_intake_studio", { p_slug: slug }));
}

export async function submitPublicIntake(
  supabase: SupabaseClient,
  slug: string,
  payload: {
    name: string;
    phone: string;
    notes: string;
    anamnesis: unknown;
    lgpd: true;
    signature: unknown;
    serviceSlug?: string;
  },
) {
  return unwrap(
    await supabase.rpc("submit_public_intake", {
      p_slug: slug,
      p_payload: payload,
    }),
  );
}
