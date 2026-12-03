import type { SupabaseClient } from "@supabase/supabase-js";
import { openClient, openContact, openNotes, type ClientSensitive } from "@/lib/crypto/records";
import type { UnlockedVault } from "@/lib/crypto/vault";

/**
 * Exportação LGPD.
 * "cifrado" é a cópia fiel do banco (não dá para ler sem a frase-senha).
 * "legivel" abre as fichas neste navegador e grava o texto no arquivo.
 * O arquivo legível é sensível: quem baixar precisa guardar como documento clínico.
 */

const TABLES = [
  "profiles",
  "services",
  "clients",
  "client_photos",
  "appointments",
  "payments",
  "pro_labore",
  "personal_expenses",
  "personal_goals",
  "reminders",
  "pending_intakes",
] as const;

export async function collectAccountData(supabase: SupabaseClient, userId: string) {
  const data: Record<string, unknown> = {};
  for (const table of TABLES) {
    const column = table === "profiles" ? "id" : "professional_id";
    const result = await supabase.from(table).select("*").eq(column, userId);
    if (result.error) {
      const missingIntake =
        table === "pending_intakes" && /pending_intakes|schema cache|does not exist/i.test(result.error.message);
      if (missingIntake) {
        data[table] = [];
        continue;
      }
      throw result.error;
    }
    data[table] = result.data ?? [];
  }
  return data;
}

export async function buildReadableExport(
  data: Record<string, unknown>,
  keys: UnlockedVault,
) {
  const clients = (data.clients as Array<Record<string, unknown>>) ?? [];
  const openedClients: Array<ClientSensitive & { id: string; created_at: unknown }> = [];
  for (const row of clients) {
    const sensitive = await openClient(keys.aesKey, String(row.ciphertext), String(row.iv));
    openedClients.push({
      id: String(row.id),
      created_at: row.created_at,
      ...sensitive,
    });
  }

  const appointments = (data.appointments as Array<Record<string, unknown>>) ?? [];
  const openedAppointments = [];
  for (const row of appointments) {
    const scheme = row.contact_scheme;
    const contact =
      scheme === "aes" || scheme === "hybrid"
        ? await openContact(keys, {
            contact_scheme: scheme,
            contact_ciphertext: (row.contact_ciphertext as string | null) ?? null,
            contact_iv: (row.contact_iv as string | null) ?? null,
            contact_wrapped_key: (row.contact_wrapped_key as string | null) ?? null,
          })
        : null;
    const notes = await openNotes(
      keys.aesKey,
      (row.notes_ciphertext as string | null) ?? null,
      (row.notes_iv as string | null) ?? null,
    );
    openedAppointments.push({
      id: row.id,
      starts_at: row.starts_at,
      ends_at: row.ends_at,
      status: row.status,
      price_cents: row.price_cents,
      service_id: row.service_id,
      client_id: row.client_id,
      contact,
      notes,
    });
  }

  return { clients: openedClients, appointments: openedAppointments };
}

export function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
