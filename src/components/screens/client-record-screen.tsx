"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { SigilaLock } from "@/components/brand/sigila-lock";
import { useToast } from "@/components/motion/toast";
import { TrialBanner } from "@/components/plan/gates";
import { clientMode } from "@/lib/plans/access";
import { AnamnesisFields, AnamnesisSummary } from "@/components/anamnesis-fields";
import { OnlineBookingBlock } from "@/components/online-booking-block";
import { NoShowHint, StatusPill } from "@/components/status-pill";
import { PatchTestSection } from "@/components/patch-test-section";
import { SignatureHandoff, SignatureMark } from "@/components/signature-pad";
import { Banner, Button, Card, Field, PageHeader, TextArea, TextInput } from "@/components/ui";
import { anamnesisSummary } from "@/lib/anamnesis";
import {
  appendSignedAnamnesis,
  asClientSensitive,
  emptyClient,
  openClient,
  type ClientSensitive,
  type PhotoMeta,
  type SignedAnamnesis,
} from "@/lib/crypto/records";
import { sanitizeSignature, type ClientSignature, type SignatureDraft } from "@/lib/signature";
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
import { formatDateTime, todayInputValue } from "@/lib/time";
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
  const [drafting, setDrafting] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [draftSignature, setDraftSignature] = useState<SignatureDraft | null>(null);
  const [stamped, setStamped] = useState<ClientSignature | null>(null);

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
      {history.some((row) => row.status === "faltou") || form.phone ? (
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <NoShowHint count={history.filter((row) => row.status === "faltou").length} />
          {form.phone ? <OnlineBookingBlock phone={form.phone} /> : null}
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
                const signing = drafting || form.anamnesisHistory.length === 0;
                if (drafting && !stamped) {
                  setError("Peça a assinatura da cliente antes de guardar a nova anamnese.");
                  setBusy(false);
                  return;
                }
                const next =
                  signing && stamped
                    ? appendSignedAnamnesis(form, {
                        id: crypto.randomUUID(),
                        anamnesis: { ...form.anamnesis, consentimento: true },
                        notes: form.notes,
                        serviceSlug: "",
                        signature: stamped,
                      })
                    : form;
                const cipher = await encryptJson(vault.aesKey, next);
                await updateClientCipher(supabase, clientId, cipher.ciphertextB64, cipher.ivB64);
                setForm(next);
                setDrafting(false);
                setStamped(null);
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
            {form.anamnesisHistory.length > 0 && !drafting ? (
              <SignedHistory
                entries={form.anamnesisHistory}
                onNew={() => {
                  const latest = form.anamnesisHistory[form.anamnesisHistory.length - 1];
                  setForm({
                    ...form,
                    anamnesis: latest ? asClientSensitive({ anamnesis: latest.anamnesis }).anamnesis : form.anamnesis,
                  });
                  setStamped(null);
                  setDrafting(true);
                }}
              />
            ) : (
              <>
                {drafting ? (
                  <p className="text-sm leading-6 text-ink-soft">
                    A versão assinada continua no histórico. Ajuste só o que mudou e peça a assinatura de novo.
                  </p>
                ) : (
                  <AnamnesisSummary lines={anamnesisSummary(form.anamnesis)} />
                )}
                <AnamnesisFields
                  value={form.anamnesis}
                  hideConsent
                  consentLabel="A cliente está ciente e autoriza o registro desta ficha para o atendimento."
                  onChange={(anamnesis) => {
                    setStamped(null);
                    setForm({ ...form, anamnesis });
                  }}
                />
                {stamped ? <SignatureMark signature={stamped} /> : null}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setSignerName(form.name);
                      setDraftSignature(null);
                      setHandoff(true);
                    }}
                  >
                    Entregar para a cliente assinar
                  </Button>
                  {drafting ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        const latest = form.anamnesisHistory[form.anamnesisHistory.length - 1];
                        setForm({
                          ...form,
                          anamnesis: latest ? asClientSensitive({ anamnesis: latest.anamnesis }).anamnesis : form.anamnesis,
                        });
                        setDrafting(false);
                        setStamped(null);
                      }}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </>
            )}
            <PatchTestSection
              tests={form.patchTests}
              today={todayInputValue()}
              onChange={(patchTests) => setForm({ ...form, patchTests })}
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
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {formatDateTime(row.starts_at)} · {formatBRL(row.price_cents)}
                  </span>
                  <StatusPill status={row.status} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <SignatureHandoff
        open={handoff}
        signerName={signerName}
        onSignerName={setSignerName}
        consent={form.anamnesis.consentimento}
        onConsent={(value) => setForm({ ...form, anamnesis: { ...form.anamnesis, consentimento: value } })}
        consentLabel="A cliente está ciente e autoriza o registro desta ficha para o atendimento."
        onDraft={setDraftSignature}
        ready={Boolean(draftSignature && form.anamnesis.consentimento && signerName.trim().length >= 2)}
        onClose={() => setHandoff(false)}
        onDone={() => {
          if (!draftSignature) return;
          const parsed = sanitizeSignature(
            { ...draftSignature, signerName, signedAt: new Date().toISOString() },
            signerName,
          );
          if (!parsed.ok || !form.anamnesis.consentimento) {
            setError(parsed.ok ? "Marque a ciência antes de devolver o celular." : parsed.error);
            return;
          }
          setForm({ ...form, name: parsed.value.signerName, anamnesis: { ...form.anamnesis, consentimento: true } });
          setStamped(parsed.value);
          setHandoff(false);
          setError(null);
        }}
      />
    </div>
  );
}

function SignedHistory({ entries, onNew }: { entries: SignedAnamnesis[]; onNew: () => void }) {
  const latest = entries[entries.length - 1];
  const older = entries.slice(0, -1).reverse();
  if (!latest) return null;
  return (
    <div className="grid gap-3">
      <div className="rounded-3xl border border-line p-4">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-clay-deep">Anamnese assinada</p>
        <div className="mt-3">
          <AnamnesisSummary lines={anamnesisSummary(latest.anamnesis)} notes={latest.notes} />
        </div>
        <div className="mt-3">
          <SignatureMark signature={latest.signature} />
        </div>
        <p className="mt-2 text-xs leading-5 text-ink-soft">Esta versão fica como foi assinada.</p>
      </div>
      {older.length > 0 ? (
        <details className="rounded-2xl border border-line p-3">
          <summary className="min-h-11 cursor-pointer text-sm font-semibold">Anamneses anteriores ({older.length})</summary>
          <div className="mt-3 grid gap-3">
            {older.map((entry) => (
              <div key={entry.id} className="rounded-2xl border border-line p-3">
                <AnamnesisSummary lines={anamnesisSummary(entry.anamnesis)} notes={entry.notes} />
                <div className="mt-3">
                  <SignatureMark signature={entry.signature} />
                </div>
              </div>
            ))}
          </div>
        </details>
      ) : null}
      <Button type="button" variant="secondary" onClick={onNew}>
        Nova anamnese
      </Button>
    </div>
  );
}
