"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { AnamnesisFields } from "@/components/anamnesis-fields";
import { IntakeShare, PendingIntakes } from "@/components/intake-tools";
import { SignatureHandoff, SignatureMark } from "@/components/signature-pad";
import { useToast } from "@/components/motion/toast";
import { canCreateClient, clientMode } from "@/lib/plans/access";
import { Banner, Button, Card, EmptyState, ExampleBadge, Field, PageHeader, TextArea, TextInput } from "@/components/ui";
import { appendSignedAnamnesis, emptyClient, openClient, type ClientSensitive } from "@/lib/crypto/records";
import { sanitizeSignature, type ClientSignature, type SignatureDraft } from "@/lib/signature";
import { encryptJson } from "@/lib/crypto/vault";
import { insertClient, listClients } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { ClientRow } from "@/lib/types";
import { formatDateTime } from "@/lib/time";

export function ClientsScreen() {
  const { userId, vault, access } = useApp();
  const toast = useToast();
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [opened, setOpened] = useState<Map<string, ClientSensitive>>(new Map());
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(emptyClient());
  const [handoff, setHandoff] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [draftSignature, setDraftSignature] = useState<SignatureDraft | null>(null);
  const [stamped, setStamped] = useState<ClientSignature | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void listClients(supabase, userId)
      .then((data) => {
        if (!cancelled) setRows(data as ClientRow[]);
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  useEffect(() => {
    if (vault.status !== "unlocked") {
      setOpened(new Map());
      return;
    }
    const aesKey = vault.aesKey;
    let cancelled = false;
    void (async () => {
      const next = new Map<string, ClientSensitive>();
      for (const row of rows) {
        try {
          next.set(row.id, await openClient(aesKey, row.ciphertext, row.iv));
        } catch {
          next.set(row.id, { ...emptyClient(), name: "Não foi possível abrir" });
        }
      }
      if (!cancelled) setOpened(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [rows, vault]);

  const unlocked = vault.status === "unlocked";
  const oldestFirst = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const indexById = new Map(oldestFirst.map((row, index) => [row.id, index]));
  const limit = access.clientLimit;
  const nearLimit = limit !== null && rows.length / limit >= 0.8;
  const visible = rows.filter((row) => {
    if (!query.trim()) return true;
    const name = opened.get(row.id)?.name ?? "";
    return name.toLocaleLowerCase("pt-BR").includes(query.trim().toLocaleLowerCase("pt-BR"));
  });

  return (
    <div>
      <PageHeader
        title="Clientes"
        lede="A lista abre no seu navegador. Nome, WhatsApp e anamnese saem daqui já cifrados. O link de autocadastro espera você guardar no cofre."
      />
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      {!unlocked ? (
        <div className="mb-4">
          <Banner tone="warn">Abra o cofre para ver os nomes e cadastrar uma ficha.</Banner>
        </div>
      ) : null}
      {vault.status === "unlocked" && rows.length > 0 && opened.size < rows.length ? (
        <p className="mb-4 text-base text-text-secondary">Abrindo as fichas neste aparelho…</p>
      ) : null}
      {limit !== null && nearLimit ? (
        <div className="mb-4">
          <Banner tone={rows.length >= limit ? "warn" : "info"}>
            {rows.length} de {limit} clientes do plano Grátis.
            {rows.length >= limit
              ? " O limite foi atingido: novas fichas ficam bloqueadas e o que passar fica só para leitura."
              : " Ainda dá para cadastrar mais algumas antes do limite."}
          </Banner>
        </div>
      ) : null}
      <div className="mb-4 grid gap-4">
        <IntakeShare />
        <PendingIntakes
          clientCount={rows.length}
          clientLimit={limit}
          onImported={() => setReloadKey((value) => value + 1)}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)]">
        <div className="grid gap-3">
          <TextInput
            placeholder="Buscar pelo nome"
            value={query}
            disabled={!unlocked}
            onChange={(event) => setQuery(event.target.value)}
          />
          {visible.length === 0 ? (
            <EmptyState
              title={query.trim() ? "Nenhuma ficha com esse nome" : "Nenhuma ficha ainda"}
              action={
                query.trim() ? undefined : (
                  <a href="#nova-ficha" className="inline-flex min-h-11 items-center font-semibold text-accent underline">
                    Cadastrar a primeira
                  </a>
                )
              }
            >
              {query.trim() ? "Tente outro nome. A busca só olha o que já abriu neste aparelho." : "Quando você cadastrar, ela aparece aqui."}
            </EmptyState>
          ) : (
            visible.map((row) => (
              <Link key={row.id} href={`/clientes/${row.id}`}>
                <Card>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-medium">{unlocked ? opened.get(row.id)?.name || "Sem nome" : "Ficha protegida"}</h2>
                      <p className="text-sm text-ink-soft">Desde {formatDateTime(row.created_at)}</p>
                    </div>
                    {row.is_example ? <ExampleBadge /> : null}
                    {clientMode(indexById.get(row.id) ?? 0, limit) === "readonly" ? (
                      <span className="text-sm text-warning">Só leitura</span>
                    ) : null}
                  </div>
                </Card>
              </Link>
            ))
          )}
        </div>
        <Card className="scroll-mt-6">
          <h2 id="nova-ficha" className="scroll-mt-6 font-sans text-2xl font-bold leading-snug tracking-tight">
            Nova ficha
          </h2>
          <p className="mt-1 text-sm leading-6 text-ink-soft">Sem e-mail. As perguntas do atendimento já vêm prontas.</p>
          <form
            className="mt-4 grid gap-3"
            onSubmit={async (event) => {
              event.preventDefault();
              if (vault.status !== "unlocked" || !userId) {
                setError("Abra o cofre para salvar a ficha.");
                return;
              }
              if (!canCreateClient(rows.length, access.clientLimit)) {
                setError("O plano Grátis guarda até 30 clientes. Os que já existem continuam só leitura. Veja os planos para cadastrar mais.");
                return;
              }
              if (!stamped) {
                setError("Entregue o celular para a cliente assinar antes de guardar.");
                return;
              }
              setBusy(true);
              setError(null);
              try {
                const supabase = createClient();
                if (!supabase) return;
                const cipher = await encryptJson(
                  vault.aesKey,
                  appendSignedAnamnesis(
                    { ...form, name: stamped.signerName, anamnesis: { ...form.anamnesis, consentimento: true } },
                    {
                      id: crypto.randomUUID(),
                      anamnesis: { ...form.anamnesis, consentimento: true },
                      notes: form.notes,
                      serviceSlug: "",
                      signature: stamped,
                    },
                  ),
                );
                await insertClient(supabase, {
                  professionalId: userId,
                  ciphertextB64: cipher.ciphertextB64,
                  ivB64: cipher.ivB64,
                });
                setForm(emptyClient());
                setStamped(null);
                setDraftSignature(null);
                setSignerName("");
                setReloadKey((value) => value + 1);
                toast("Ficha cifrada neste aparelho.");
              } catch (caught) {
                setError(humanizeError(caught));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Nome">
              <TextInput required disabled={!unlocked} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="WhatsApp">
              <TextInput
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                disabled={!unlocked}
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
              />
            </Field>
            <AnamnesisFields
              value={form.anamnesis}
              disabled={!unlocked}
              hideConsent
              consentLabel="A cliente está ciente e autoriza o registro desta ficha para o atendimento."
              onChange={(anamnesis) => {
                setStamped(null);
                setForm({ ...form, anamnesis });
              }}
            />
            {stamped ? <SignatureMark signature={stamped} /> : null}
            <Button
              type="button"
              variant="secondary"
              disabled={!unlocked}
              onClick={() => {
                setSignerName(form.name);
                setDraftSignature(null);
                setHandoff(true);
              }}
            >
              Entregar para a cliente assinar
            </Button>
            <Field label="Observações adicionais">
              <TextArea disabled={!unlocked} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
            </Field>
            <Button type="submit" disabled={!unlocked || busy}>
              {busy ? "Cifrando…" : "Salvar ficha"}
            </Button>
          </form>
        </Card>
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
          setForm({ ...form, name: parsed.value.signerName });
          setStamped(parsed.value);
          setHandoff(false);
          setError(null);
        }}
      />
    </div>
  );
}
