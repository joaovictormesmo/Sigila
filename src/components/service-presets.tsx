"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { useToast } from "@/components/motion/toast";
import { Button } from "@/components/ui";
import { insertServicePresets, listServices } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { formatBRL } from "@/lib/money";
import {
  SERVICE_PRESETS,
  presetsMissing,
  type ServicePreset,
} from "@/lib/services/presets";
import { createClient } from "@/lib/supabase/client";

export function ServicePresetPicker({
  existingNames,
  selectedIds,
  onToggle,
  disabled,
}: {
  existingNames: readonly string[];
  selectedIds?: readonly string[];
  onToggle?: (preset: ServicePreset) => void;
  disabled?: boolean;
}) {
  const missing = new Set(presetsMissing(existingNames, SERVICE_PRESETS).map((preset) => preset.id));
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Serviços sugeridos">
      {SERVICE_PRESETS.map((preset) => {
        const already = !missing.has(preset.id);
        const selected = selectedIds?.includes(preset.id) ?? false;
        return (
          <button
            key={preset.id}
            type="button"
            disabled={disabled || already || !onToggle}
            aria-pressed={selected}
            onClick={() => onToggle?.(preset)}
            className={`inline-flex min-h-11 max-w-full items-center rounded-full border px-4 py-2 text-left text-sm leading-5 font-semibold disabled:opacity-60 ${
              selected
                ? "border-transparent bg-primary text-on-primary"
                : "border-border bg-surface text-text-primary"
            }`}
          >
            <span className="whitespace-normal">
              {preset.name}
              <span className={`font-medium ${selected ? "text-on-primary/80" : "text-ink-soft"}`}>
                {" "}
                · {preset.category} · {preset.durationMinutes} min · {formatBRL(preset.priceCents)}
                {preset.variants.length > 0 ? " · com opções" : ""}
                {already ? " · já na lista" : ""}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SuggestedServices({ onChanged }: { onChanged?: () => void }) {
  const { userId } = useApp();
  const toast = useToast();
  const [names, setNames] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  async function reload() {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    const rows = (await listServices(supabase, userId)) as Array<{ name: string }>;
    setNames(rows.map((row) => row.name));
    setLoaded(true);
  }

  useEffect(() => {
    void reload().catch((caught) => setError(humanizeError(caught)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const missing = presetsMissing(names, SERVICE_PRESETS);

  async function add(presets: readonly ServicePreset[]) {
    if (!userId) return;
    const fresh = presetsMissing(names, presets);
    if (fresh.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      if (!supabase) return;
      await insertServicePresets(supabase, userId, fresh);
      await reload();
      onChanged?.();
      toast(fresh.length === 1 ? `${fresh[0].name} entrou na lista.` : "Serviços sugeridos adicionados.");
    } catch (caught) {
      setError(humanizeError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-3">
      <div>
        <h2 className="font-sans text-2xl font-bold leading-snug tracking-tight">Serviços sugeridos</h2>
        <p className="mt-1 text-sm leading-6 text-ink-soft">
          Um toque adiciona, já com categoria, respiro e opções. O que você já cadastrou com o mesmo nome não muda e
          não duplica.
        </p>
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <ServicePresetPicker
        existingNames={names}
        disabled={busy || !loaded}
        onToggle={(preset) => void add([preset])}
      />
      <Button type="button" disabled={busy || !loaded || missing.length === 0} onClick={() => void add(SERVICE_PRESETS)}>
        {busy ? "Adicionando…" : missing.length === 0 ? "Sugestões já estão na lista" : "Adicionar serviços sugeridos"}
      </Button>
    </div>
  );
}
