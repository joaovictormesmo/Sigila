import type { SupabaseClient } from "@supabase/supabase-js";
import { emptyAnamnesis } from "@/lib/anamnesis";
import { encryptJson } from "@/lib/crypto/vault";
import {
  createAppointment,
  insertClient,
  insertExpense,
  insertProLabore,
  upsertGoal,
} from "@/lib/data/queries";
import { addCalendarDays, todayInputValue, zonedWallTimeToUtc } from "@/lib/time";

/**
 * Linhas fictícias para a profissional ver o app cheio.
 * Tudo que é pessoal da "cliente" é cifrado com o cofre dela antes de gravar.
 * O prefixo EXEMPLO e a coluna is_example permitem apagar depois.
 */

async function removeExample(supabase: SupabaseClient, userId: string) {
  const clients = await supabase
    .from("clients")
    .select("id")
    .eq("professional_id", userId)
    .eq("is_example", true);
  if (clients.error) throw clients.error;
  const ids = (clients.data ?? []).map((row) => row.id as string);
  if (ids.length > 0) {
    const photos = await supabase.from("client_photos").select("storage_path").in("client_id", ids);
    if (photos.error) throw photos.error;
    const paths = (photos.data ?? []).map((row) => row.storage_path as string);
    if (paths.length > 0) {
      const removed = await supabase.storage.from("fichas").remove(paths);
      if (removed.error) throw removed.error;
    }
  }

  const appointments = await supabase
    .from("appointments")
    .select("id")
    .eq("professional_id", userId)
    .eq("is_example", true);
  if (appointments.error) throw appointments.error;
  const appointmentIds = (appointments.data ?? []).map((row) => row.id as string);
  if (appointmentIds.length > 0) {
    const reminders = await supabase.from("reminders").delete().in("appointment_id", appointmentIds);
    if (reminders.error) throw reminders.error;
  }

  for (const table of [
    "payments",
    "appointments",
    "clients",
    "services",
    "pro_labore",
    "personal_expenses",
    "personal_goals",
  ]) {
    const deleted = await supabase.from(table).delete().eq("professional_id", userId).eq("is_example", true);
    if (deleted.error) throw deleted.error;
  }
}

export async function clearExampleData(supabase: SupabaseClient, userId: string) {
  await removeExample(supabase, userId);
}

export async function loadExampleData(
  supabase: SupabaseClient,
  userId: string,
  aesKey: CryptoKey,
) {
  await removeExample(supabase, userId);

  const servicesResult = await supabase
    .from("services")
    .insert([
      {
        professional_id: userId,
        name: "EXEMPLO — Manicure simples",
        duration_minutes: 60,
        price_cents: 5000,
        material_cost_cents: 800,
        is_example: true,
      },
      {
        professional_id: userId,
        name: "EXEMPLO — Escova",
        duration_minutes: 90,
        price_cents: 12000,
        material_cost_cents: 1500,
        is_example: true,
      },
    ])
    .select("*");
  if (servicesResult.error) throw servicesResult.error;
  const manicure = servicesResult.data.find((row) => row.duration_minutes === 60);
  const escova = servicesResult.data.find((row) => row.duration_minutes === 90);
  if (!manicure || !escova) throw new Error("Não consegui gravar os serviços de exemplo.");

  const clientCipher = await encryptJson(aesKey, {
    name: "Cliente Exemplo",
    phone: "11900000000",
    email: "cliente.exemplo@sigila.local",
    birthdate: "",
    address: "",
    notes: "EXEMPLO FICTÍCIO. Apague estes dados quando não precisar mais.",
    anamnesis: {
      ...emptyAnamnesis(),
      alergias: "sim",
      alergiasQual: "esmalte vermelho",
      herpes: "nao",
      tipoPele: "mista",
      consentimento: true,
    },
  });
  const client = await insertClient(supabase, {
    professionalId: userId,
    ciphertextB64: clientCipher.ciphertextB64,
    ivB64: clientCipher.ivB64,
    isExample: true,
  });

  const contact = await encryptJson(aesKey, {
    name: "Cliente Exemplo",
    phone: "11900000000",
  });
  const note = await encryptJson(aesKey, "EXEMPLO — observação fictícia do horário.");

  const today = todayInputValue();
  const yesterday = addCalendarDays(today, -1);
  const soon = addCalendarDays(today, 2);

  const yesterdayStart = zonedWallTimeToUtc(yesterday, "07:00");
  const soonStart = zonedWallTimeToUtc(soon, "07:00");
  const laterStart = zonedWallTimeToUtc(soon, "09:00");

  const done = await createAppointment(supabase, {
    professionalId: userId,
    clientId: client.id,
    serviceId: manicure.id,
    startsAt: yesterdayStart.toISOString(),
    endsAt: new Date(yesterdayStart.getTime() + 60 * 60_000).toISOString(),
    priceCents: manicure.price_cents,
    materialCostCents: manicure.material_cost_cents,
    contactCipher: contact,
    notesCipher: note,
    isExample: true,
    status: "concluido",
  });

  await createAppointment(supabase, {
    professionalId: userId,
    clientId: client.id,
    serviceId: escova.id,
    startsAt: soonStart.toISOString(),
    endsAt: new Date(soonStart.getTime() + 90 * 60_000).toISOString(),
    priceCents: escova.price_cents,
    materialCostCents: escova.material_cost_cents,
    contactCipher: contact,
    notesCipher: null,
    isExample: true,
  });

  const fiadoAppointment = await createAppointment(supabase, {
    professionalId: userId,
    clientId: client.id,
    serviceId: manicure.id,
    startsAt: laterStart.toISOString(),
    endsAt: new Date(laterStart.getTime() + 60 * 60_000).toISOString(),
    priceCents: manicure.price_cents,
    materialCostCents: manicure.material_cost_cents,
    contactCipher: contact,
    notesCipher: null,
    isExample: true,
  });

  const paid = await supabase
    .from("payments")
    .update({
      method: "dinheiro",
      status: "pago",
      paid_at: yesterdayStart.toISOString(),
      gateway: "manual",
      gateway_ref: `manual:${done.id}`,
    })
    .eq("appointment_id", done.id);
  if (paid.error) throw paid.error;

  const fiado = await supabase
    .from("payments")
    .update({ method: "fiado", status: "pendente", gateway: "manual" })
    .eq("appointment_id", fiadoAppointment.id);
  if (fiado.error) throw fiado.error;

  const month = today.slice(0, 7);
  await insertProLabore(supabase, {
    professionalId: userId,
    amountCents: 30000,
    transferredOn: today,
    note: "EXEMPLO — transferência fictícia para a conta pessoal",
    isExample: true,
  });
  await insertExpense(supabase, {
    professionalId: userId,
    description: "EXEMPLO — mercado",
    category: "Alimentação",
    amountCents: 8000,
    dueOn: today,
    isExample: true,
  });
  await upsertGoal(supabase, {
    professionalId: userId,
    month: `${month}-01`,
    label: "EXEMPLO — reserva do mês",
    targetCents: 20000,
    isExample: true,
  });
}
