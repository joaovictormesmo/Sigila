"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { SuggestedServices } from "@/components/service-presets";
import { Banner, Button, Card, EmptyState, ExampleBadge, Field, PageHeader, TextInput } from "@/components/ui";
import { deleteService, listServices, saveService } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import type { ServiceRow } from "@/lib/types";
import { formatDuration } from "@/lib/time";

const emptyForm = {
  id: "",
  name: "",
  duration: "60",
  price: "",
  material: "",
  active: true,
};

export function ServicesScreen() {
  const { userId } = useApp();
  const [rows, setRows] = useState<ServiceRow[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function reload() {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    setRows((await listServices(supabase, userId)) as ServiceRow[]);
  }

  useEffect(() => {
    void reload().catch((caught) => setError(humanizeError(caught)));
    // reload fecha sobre userId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  return (
    <div>
      <PageHeader
        title="Serviços"
        lede="Nome, duração, preço e o custo de material de cada procedimento. O preço fica gravado no atendimento, então mudar depois não reescreve o passado."
      />
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <Card className="mb-4">
        <SuggestedServices onChanged={() => void reload().catch((caught) => setError(humanizeError(caught)))} />
      </Card>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-3">
          {rows.length === 0 ? (
            <EmptyState
              title="Nenhum serviço ainda"
              action={<a href="#novo-servico" className="inline-flex min-h-11 items-center text-accent underline">Cadastrar serviço</a>}
            >
              Cadastre o que você faz. O link público só mostra os ativos.
            </EmptyState>
          ) : (
            rows.map((row) => (
              <Card key={row.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-medium">{row.name}</h2>
                      {row.is_example ? <ExampleBadge /> : null}
                      {!row.active ? <span className="text-xs text-ink-soft">Arquivado</span> : null}
                    </div>
                    <p className="text-sm text-ink-soft">
                      {formatDuration(row.duration_minutes)} · {formatBRL(row.price_cents)} · material{" "}
                      {formatBRL(row.material_cost_cents)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setForm({
                          id: row.id,
                          name: row.name,
                          duration: String(row.duration_minutes),
                          price: (row.price_cents / 100).toFixed(2).replace(".", ","),
                          material: (row.material_cost_cents / 100).toFixed(2).replace(".", ","),
                          active: row.active,
                        })
                      }
                    >
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={async () => {
                        if (!confirm("Apagar este serviço? Atendimentos antigos continuam, sem o nome.")) return;
                        const supabase = createClient();
                        if (!supabase) return;
                        try {
                          await deleteService(supabase, row.id);
                          await reload();
                        } catch (caught) {
                          setError(humanizeError(caught));
                        }
                      }}
                    >
                      Apagar
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
        <Card className="scroll-mt-6">
          <h2 id="novo-servico" className="scroll-mt-6 font-sans text-2xl font-bold leading-snug tracking-tight">
            {form.id ? "Editar serviço" : "Novo serviço"}
          </h2>
          <form
            className="mt-4 grid gap-3"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!userId) return;
              const price = parseBRLToCents(form.price);
              const material = parseBRLToCents(form.material || "0");
              const duration = Number(form.duration);
              if (price === null || material === null || !Number.isFinite(duration)) {
                setError("Preço, material e duração precisam ser números.");
                return;
              }
              setBusy(true);
              setError(null);
              try {
                const supabase = createClient();
                if (!supabase) return;
                await saveService(supabase, {
                  id: form.id || undefined,
                  professionalId: userId,
                  name: form.name.trim(),
                  durationMinutes: duration,
                  priceCents: price,
                  materialCostCents: material,
                  active: form.active,
                });
                setForm(emptyForm);
                await reload();
              } catch (caught) {
                setError(humanizeError(caught));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field label="Nome">
              <TextInput required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Duração (minutos)">
              <TextInput
                required
                inputMode="numeric"
                value={form.duration}
                onChange={(event) => setForm({ ...form, duration: event.target.value })}
              />
            </Field>
            <Field label="Preço">
              <TextInput
                required
                inputMode="decimal"
                placeholder="80,00"
                value={form.price}
                onChange={(event) => setForm({ ...form, price: event.target.value })}
              />
            </Field>
            <Field label="Custo de material">
              <TextInput
                inputMode="decimal"
                placeholder="8,00"
                value={form.material}
                onChange={(event) => setForm({ ...form, material: event.target.value })}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm({ ...form, active: event.target.checked })}
              />
              Ativo no link público
            </label>
            <Button type="submit" disabled={busy}>
              {busy ? "Salvando…" : "Salvar"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
