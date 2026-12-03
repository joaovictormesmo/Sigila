"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/app-provider";
import { useToast } from "@/components/motion/toast";
import { AnamnesisSummary } from "@/components/anamnesis-fields";
import { SignatureMark } from "@/components/signature-pad";
import { Banner, Button, Card } from "@/components/ui";
import { asAnamnesis, anamnesisSummary } from "@/lib/anamnesis";
import { vaultFromIntake } from "@/lib/crypto/records";
import { asSignature } from "@/lib/signature";
import { encryptJson } from "@/lib/crypto/vault";
import { deletePendingIntake, insertClient, listPendingIntakes } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { canCreateClient } from "@/lib/plans/access";
import { createClient } from "@/lib/supabase/client";
import type { PendingIntakeRow } from "@/lib/types";
import { formatDateTime } from "@/lib/time";
import { buildIntakeInvite, buildWaShareLink } from "@/lib/whatsapp/sender";

export function IntakeShare() {
  const { profile } = useApp();
  const toast = useToast();
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const slug = profile?.slug ?? "";
  const url = slug && origin ? `${origin}/c/${slug}` : "";
  const invite = url
    ? buildIntakeInvite({ businessName: profile?.business_name ?? "", url })
    : "";

  return (
    <Card>
      <h2 className="font-sans text-2xl font-bold leading-snug tracking-tight">Autocadastro</h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        Mande o link antes do horário. A cliente preenche nome, WhatsApp e a anamnese. Você guarda no cofre com um
        toque. A frase-senha não sai daqui.
      </p>
      {url ? (
        <div className="mt-4 grid gap-2">
          <p className="break-all text-sm font-medium">{url}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                void navigator.clipboard.writeText(url).then(
                  () => toast("Link da ficha copiado."),
                  () => toast("Não foi possível copiar. Segure o link e copie."),
                );
              }}
            >
              Copiar link
            </Button>
            <a
              className="inline-flex min-h-11 items-center justify-center rounded-[40px] bg-primary px-4 text-base font-semibold text-on-primary"
              href={buildWaShareLink(invite)}
              target="_blank"
              rel="noreferrer"
            >
              Enviar no WhatsApp
            </a>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm">
          Defina o link do estúdio em{" "}
          <Link href="/ajustes" className="font-semibold text-accent underline">
            Ajustes
          </Link>{" "}
          para mandar o autocadastro.
        </p>
      )}
    </Card>
  );
}

export function PendingIntakes({
  clientCount,
  clientLimit,
  onImported,
}: {
  clientCount: number;
  clientLimit: number | null;
  onImported: () => void;
}) {
  const { userId, vault } = useApp();
  const toast = useToast();
  const [rows, setRows] = useState<PendingIntakeRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [importedNow, setImportedNow] = useState(0);
  const [needsMigration, setNeedsMigration] = useState(false);

  useEffect(() => {
    setImportedNow(0);
  }, [clientCount]);

  useEffect(() => {
    if (!userId || vault.status !== "unlocked") {
      setRows([]);
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void listPendingIntakes(supabase, userId)
      .then((data) => {
        if (!cancelled) setRows((data ?? []) as PendingIntakeRow[]);
      })
      .catch((caught) => {
        if (!cancelled) {
          const message = humanizeError(caught);
          if (/pending_intakes|schema cache|does not exist/i.test(message)) {
            setNeedsMigration(true);
            setRows([]);
            return;
          }
          setError(message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId, vault.status, reloadKey]);

  if (vault.status !== "unlocked") {
    return (
      <Card>
        <h2 className="font-sans text-2xl font-bold leading-snug tracking-tight">Cadastros pendentes</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Abra o cofre para ver quem preencheu o link e guardar a ficha cifrada.
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="font-sans text-2xl font-bold leading-snug tracking-tight">Cadastros pendentes</h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        Ainda está em texto, visível só para você. Ao guardar, a ficha entra no cofre e esta cópia é apagada.
      </p>
      {error ? (
        <div className="mt-3">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      {needsMigration ? (
        <p className="mt-3 text-sm leading-6 text-ink-soft">
          O autocadastro ainda não está no banco. Rode o arquivo supabase/migrations/20261201120000_pending_intakes.sql no SQL Editor.
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">Nenhum cadastro esperando.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {rows.map((row) => {
            const anamnesis = asAnamnesis(row.anamnesis);
            const lines = anamnesisSummary(anamnesis);
            const signed = asSignature(row.signature);
            return (
              <li key={row.id} className="rounded-2xl border border-border p-3">
                <p className="font-medium">{row.name}</p>
                <p className="text-sm text-ink-soft">
                  {row.phone || "Sem WhatsApp"} · {formatDateTime(row.created_at)}
                </p>
                <div className="mt-3 grid gap-3">
                  <AnamnesisSummary lines={lines} notes={row.notes} />
                  {signed ? <SignatureMark signature={signed.signature} /> : null}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={busyId !== null}
                    onClick={async () => {
                      if (vault.status !== "unlocked" || !userId) return;
                      if (!canCreateClient(clientCount + importedNow, clientLimit)) {
                        setError(
                          "O plano Grátis guarda até 30 clientes. Guarde este cadastro quando houver vaga, ou veja os planos.",
                        );
                        return;
                      }
                      setBusyId(row.id);
                      setError(null);
                      try {
                        const supabase = createClient();
                        if (!supabase) return;
                        const sensitive = vaultFromIntake({
                          name: row.name,
                          phone: row.phone,
                          notes: row.notes,
                          anamnesis,
                          signature: row.signature,
                          entryId: row.id,
                        });
                        const cipher = await encryptJson(vault.aesKey, sensitive);
                        await insertClient(supabase, {
                          professionalId: userId,
                          ciphertextB64: cipher.ciphertextB64,
                          ivB64: cipher.ivB64,
                        });
                        try {
                          await deletePendingIntake(supabase, row.id);
                          toast("Ficha cifrada neste aparelho. O texto pendente foi apagado.");
                        } catch (caught) {
                          setError(
                            `${humanizeError(caught)} A ficha já está no cofre. Descarte o pendente para não duplicar.`,
                          );
                        }
                        setImportedNow((value) => value + 1);
                        onImported();
                        setReloadKey((value) => value + 1);
                      } catch (caught) {
                        setError(humanizeError(caught));
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    {busyId === row.id ? "Cifrando…" : "Guardar no cofre"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busyId !== null}
                    onClick={async () => {
                      if (!window.confirm("Descartar este cadastro? O texto sai do banco e não entra no cofre.")) return;
                      setBusyId(row.id);
                      setError(null);
                      try {
                        const supabase = createClient();
                        if (!supabase) return;
                        await deletePendingIntake(supabase, row.id);
                        setReloadKey((value) => value + 1);
                        toast("Cadastro descartado.");
                      } catch (caught) {
                        setError(humanizeError(caught));
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    Descartar
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
