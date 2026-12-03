"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { SigilaLock } from "@/components/brand/sigila-lock";
import { useToast } from "@/components/motion/toast";
import { TrialBanner } from "@/components/plan/gates";
import { clientMode } from "@/lib/plans/access";
import { AnamnesisFields, AnamnesisSummary } from "@/components/anamnesis-fields";
import { Banner, Button, Card, Field, PageHeader, TextArea, TextInput } from "@/components/ui";
import { anamnesisSummary } from "@/lib/anamnesis";
import { asClientSensitive, emptyClient, openClient, type ClientSensitive, type PhotoMeta } from "@/lib/crypto/records";
import { decryptBytes, decryptJson, encryptBytes, encryptJson } from "@/lib/crypto/vault";
import {
  deleteClient,
  deletePhoto,
  insertPhoto,
  listAppointments,
  listPhotos,
  updateClientCipher,
} from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { formatBRL } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import type { AppointmentRow, PhotoRow } from "@/lib/types";
import { formatDateTime } from "@/lib/time";
import { useRouter } from "next/navigation";

/** Cópia com ArrayBuffer próprio. O TypeScript não aceita todo Uint8Array dentro de Blob. */
function bytesToCopy(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export function ClientRecordScreen({ clientId }: { clientId: string }) {
  const { userId, vault, access } = useApp();
  const toast = useToast();
  const [overLimit, setOverLimit] = useState(false);
  const fichaReadOnly = !access.features.fichas || overLimit;
  const router = useRouter();
  const [form, setForm] = useState<ClientSensitive>(emptyClient());
  const [loaded, setLoaded] = useState(false);
  const [history, setHistory] = useState<AppointmentRow[]>([]);
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [preview, setPreview] = useState<{ id: string; url: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lockOpen, setLockOpen] = useState(true);
  const [emailOnFile, setEmailOnFile] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  useEffect(() => {
    if (!userId || vault.status !== "unlocked") return;
    const supabase = createClient();
    if (!supabase) return;
    const aesKey = vault.aesKey;
    let cancelled = false;
    void (async () => {
      try {
        const clientResult = await supabase.from("clients").select("*").eq("id", clientId).maybeSingle();
        if (clientResult.error) throw clientResult.error;
        if (!clientResult.data) throw new Error("Ficha não encontrada.");
        const sensitive = await openClient(aesKey, clientResult.data.ciphertext, clientResult.data.iv);
        const older = await supabase
          .from("clients")
          .select("id", { count: "exact", head: true })
          .eq("professional_id", userId)
          .lt("created_at", clientResult.data.created_at);
        if (!cancelled) setOverLimit(clientMode(older.count ?? 0, access.clientLimit) === "readonly");
        const [appointments, photoRows] = await Promise.all([
          listAppointments(supabase, userId),
          listPhotos(supabase, clientId),
        ]);
        if (cancelled) return;
        const opened = asClientSensitive(sensitive);
        setEmailOnFile(opened.email.trim().length > 0);
        setForm(opened);
        setHistory((appointments as AppointmentRow[]).filter((row) => row.client_id === clientId));
        setPhotos(photoRows as PhotoRow[]);
        setLoaded(true);
      } catch (caught) {
        if (!cancelled) setError(humanizeError(caught));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, vault, clientId, access.clientLimit]);

  if (vault.status === "loading" || (vault.status === "unlocked" && !loaded && !error)) {
    return (
      <div aria-busy="true">
        <PageHeader title="Ficha" lede="Abrindo a ficha neste aparelho…" />
        <div className="skeleton h-40 rounded-3xl" />
      </div>
    );
  }

  if (vault.status !== "unlocked") {
    return (
      <div>
        <PageHeader title="Ficha protegida" lede="Abra o cofre para ler e editar esta ficha." />
        <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-5">
          <SigilaLock open={false} size={64} label="Ficha cifrada" />
          <div>
            <p className="font-mono text-sm break-all text-text-faint">ciphertext · {clientId.slice(0, 8)}…</p>
            <p className="mt-2 text-sm leading-6 text-text-secondary">
              O conteúdo não desce pronto do servidor. Sem a frase-senha, esta tela fica protegida de propósito.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={form.name || "Ficha"}
        lede="Tudo que você salvar aqui é cifrado antes de sair do navegador."
        action={
          <Link href="/clientes" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline">
            Voltar
          </Link>
        }
      />
      {fichaReadOnly ? (
        <div className="mb-4">
          <TrialBanner />
          <p className="mt-2 text-sm text-ink-soft">A ficha fica só leitura no plano Grátis. Nada é apagado.</p>
        </div>
      ) : null}
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <div className={`grid gap-4 lg:grid-cols-[1fr_300px] ${fichaReadOnly ? "pointer-events-none opacity-70" : ""}`}>
        <Card>
          <form
            className="grid gap-3"
            onSubmit={async (event) => {
              event.preventDefault();
              if (vault.status !== "unlocked") return;
              setBusy(true);
              setError(null);
              try {
                const supabase = createClient();
                if (!supabase) return;
                const cipher = await encryptJson(vault.aesKey, form);
                await updateClientCipher(supabase, clientId, cipher.ciphertextB64, cipher.ivB64);
                setLockOpen(false);
                toast("Ficha cifrada neste aparelho.");
                window.setTimeout(() => setLockOpen(true), 1200);
              } catch (caught) {
                setError(humanizeError(caught));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Nome">
              <TextInput value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            </Field>
            <Field label="WhatsApp">
              <TextInput value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </Field>
            {emailOnFile ? (
              <Field label="E-mail" hint="Esta ficha já tinha e-mail. A ficha nova não pede.">
                <TextInput value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </Field>
            ) : null}
            <AnamnesisSummary lines={anamnesisSummary(form.anamnesis)} />
            <AnamnesisFields
              value={form.anamnesis}
              consentLabel="A cliente está ciente e autoriza o registro desta ficha para o atendimento."
              onChange={(anamnesis) => setForm({ ...form, anamnesis })}
            />
            <Field label="Observações adicionais">
              <TextArea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
            </Field>
            <Field label="Nascimento">
              <TextInput type="date" value={form.birthdate} onChange={(event) => setForm({ ...form, birthdate: event.target.value })} />
            </Field>
            <Field label="Endereço">
              <TextInput value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <SigilaLock open={lockOpen} size={48} label={lockOpen ? "Ficha aberta" : "Ficha cifrada"} />
              <Button type="submit" disabled={!loaded || busy}>
                {busy ? "Cifrando…" : "Salvar ficha"}
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={async () => {
                  if (!window.confirm("Apagar esta ficha e as fotos dela?")) return;
                  const supabase = createClient();
                  if (!supabase) return;
                  try {
                    for (const photo of photos) {
                      await deletePhoto(supabase, photo.id, photo.storage_path);
                    }
                    await deleteClient(supabase, clientId);
                    router.push("/clientes");
                  } catch (caught) {
                    setError(humanizeError(caught));
                  }
                }}
              >
                Apagar ficha
              </Button>
            </div>
          </form>
        </Card>
        <div className="grid gap-4">
          <Card>
            <h2 className="font-sans font-bold tracking-tight text-2xl">Fotos</h2>
            <p className="mt-1 text-sm text-ink-soft">O arquivo sobe cifrado. O Storage não vê a imagem.</p>
            <input
              className="mt-3 block w-full text-sm"
              type="file"
              accept="image/*"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file || vault.status !== "unlocked" || !userId) return;
                if (file.size > 8 * 1024 * 1024) {
                  setError("A foto precisa ter no máximo 8 MB.");
                  return;
                }
                setBusy(true);
                setError(null);
                try {
                  const supabase = createClient();
                  if (!supabase) return;
                  const encrypted = await encryptBytes(vault.aesKey, new Uint8Array(await file.arrayBuffer()));
                  const meta = await encryptJson(vault.aesKey, {
                    mime: file.type || "image/jpeg",
                    filename: file.name,
                  } satisfies PhotoMeta);
                  const id = crypto.randomUUID();
                  const path = `${userId}/${clientId}/${id}.bin`;
                  const uploaded = await supabase.storage
                    .from("fichas")
                    .upload(path, new Blob([bytesToCopy(encrypted.ciphertext)]), {
                      contentType: "application/octet-stream",
                      upsert: false,
                    });
                  if (uploaded.error) throw uploaded.error;
                  await insertPhoto(supabase, {
                    id,
                    professionalId: userId,
                    clientId,
                    storagePath: path,
                    ivB64: encrypted.ivB64,
                    metaCiphertextB64: meta.ciphertextB64,
                    metaIvB64: meta.ivB64,
                  });
                  setPhotos((current) => [
                    {
                      id,
                      storage_path: path,
                      iv: encrypted.ivB64,
                      meta_ciphertext: meta.ciphertextB64,
                      meta_iv: meta.ivB64,
                      created_at: new Date().toISOString(),
                    },
                    ...current,
                  ]);
                } catch (caught) {
                  setError(humanizeError(caught));
                } finally {
                  setBusy(false);
                }
              }}
            />
            <ul className="mt-3 grid gap-2">
              {photos.map((photo) => (
                <li key={photo.id} className="flex items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    className="underline"
                    onClick={async () => {
                      if (vault.status !== "unlocked") return;
                      const supabase = createClient();
                      if (!supabase) return;
                      const downloaded = await supabase.storage.from("fichas").download(photo.storage_path);
                      if (downloaded.error || !downloaded.data) {
                        setError(humanizeError(downloaded.error));
                        return;
                      }
                      const plain = await decryptBytes(
                        vault.aesKey,
                        new Uint8Array(await downloaded.data.arrayBuffer()),
                        photo.iv,
                      );
                      const meta = await decryptJson<PhotoMeta>(vault.aesKey, photo.meta_ciphertext, photo.meta_iv);
                      if (preview) URL.revokeObjectURL(preview.url);
                      setPreview({
                        id: photo.id,
                        url: URL.createObjectURL(new Blob([bytesToCopy(plain)], { type: meta.mime || "image/jpeg" })),
                        name: meta.filename || "foto",
                      });
                    }}
                  >
                    Ver
                  </button>
                  <button
                    type="button"
                    className="text-danger"
                    onClick={async () => {
                      const supabase = createClient();
                      if (!supabase) return;
                      await deletePhoto(supabase, photo.id, photo.storage_path);
                      setPhotos((current) => current.filter((item) => item.id !== photo.id));
                      if (preview?.id === photo.id) {
                        URL.revokeObjectURL(preview.url);
                        setPreview(null);
                      }
                    }}
                  >
                    Apagar
                  </button>
                </li>
              ))}
            </ul>
            {preview ? (
              // A foto só existe decifrada nesta aba. next/image não serve blob: da memória.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.url} alt={preview.name} className="mt-3 w-full rounded-2xl" />
            ) : null}
          </Card>
          <Card>
            <h2 className="font-sans font-bold tracking-tight text-2xl">Histórico</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {history.length === 0 ? <li className="text-ink-soft">Nenhum horário ligado a esta ficha.</li> : null}
              {history.map((row) => (
                <li key={row.id}>
                  {formatDateTime(row.starts_at)} · {formatBRL(row.price_cents)} · {row.status}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
