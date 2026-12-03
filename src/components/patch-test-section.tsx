"use client";

import { useState } from "react";
import { Button, Field, TextArea, TextInput } from "@/components/ui";
import { DEFAULT_PATCH_VALIDITY_MONTHS } from "@/lib/clinical";
import {
  asPatchTest,
  formatShortDate,
  patchTestBadge,
  patchTestStatus,
  type PatchResult,
  type PatchTest,
} from "@/lib/patch-test";

export function PatchTestSection({
  tests,
  onChange,
  today,
  disabled,
}: {
  tests: PatchTest[];
  onChange: (next: PatchTest[]) => void;
  today: string;
  disabled?: boolean;
}) {
  const status = patchTestStatus(tests, today);
  const badge = patchTestBadge(status);
  const [material, setMaterial] = useState("");
  const [performedOn, setPerformedOn] = useState(today);
  const [result, setResult] = useState<PatchResult>("aprovado");
  const [months, setMonths] = useState(String(DEFAULT_PATCH_VALIDITY_MONTHS));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="grid gap-3 rounded-3xl border border-line bg-card p-4" aria-label="Teste de contato">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-sans text-2xl font-bold tracking-tight">Teste de contato</h2>
        {badge ? (
          <span
            className={`inline-flex min-h-8 items-center rounded-full border px-3 text-xs font-semibold ${
              status.kind === "valido"
                ? "border-accent text-accent"
                : status.kind === "reacao"
                  ? "border-danger text-danger"
                  : "border-warning text-warning"
            }`}
          >
            {badge}
          </span>
        ) : (
          <span className="text-xs text-ink-soft">Nenhum teste ainda</span>
        )}
      </div>
      <p className="text-sm leading-6 text-ink-soft">
        Material, data e resultado ficam no cofre, junto com a ficha. O servidor não lê este texto.
      </p>
      {tests.length > 0 ? (
        <ul className="grid gap-2">
          {tests.map((test) => (
            <li key={test.id} className="rounded-2xl border border-line px-3 py-2 text-sm leading-6">
              <p className="font-medium">
                {test.material} · {test.result === "aprovado" ? "Aprovado" : "Reação"}
              </p>
              <p className="text-ink-soft">
                {formatShortDate(test.performedOn)} · vale {test.validityMonths} meses
                {test.note ? ` · ${test.note}` : ""}
              </p>
              <button
                type="button"
                className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-accent"
                disabled={disabled}
                onClick={() => onChange(tests.filter((item) => item.id !== test.id))}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <Field label="Material ou procedimento" hint="Ex.: henna, pigmento.">
        <TextInput
          value={material}
          maxLength={80}
          disabled={disabled}
          onChange={(event) => setMaterial(event.target.value)}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Data">
          <TextInput
            type="date"
            value={performedOn}
            disabled={disabled}
            onChange={(event) => setPerformedOn(event.target.value)}
          />
        </Field>
        <Field label="Validade (meses)">
          <TextInput
            inputMode="numeric"
            value={months}
            disabled={disabled}
            onChange={(event) => setMonths(event.target.value)}
          />
        </Field>
      </div>
      <div className="flex gap-2" role="group" aria-label="Resultado do teste">
        {(
          [
            ["aprovado", "Aprovado"],
            ["reacao", "Reação"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={result === value}
            disabled={disabled}
            onClick={() => setResult(value)}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${
              result === value ? "bg-primary text-on-primary" : "border border-line bg-surface"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <Field label="Observação curta">
        <TextArea value={note} maxLength={200} disabled={disabled} onChange={(event) => setNote(event.target.value)} />
      </Field>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <Button
        type="button"
        variant="secondary"
        disabled={disabled}
        onClick={() => {
          const parsed = asPatchTest({
            id: crypto.randomUUID(),
            material,
            performedOn,
            result,
            validityMonths: Number(months) || DEFAULT_PATCH_VALIDITY_MONTHS,
            note,
          });
          if (!parsed) {
            setError("Diga o material e a data do teste.");
            return;
          }
          setError(null);
          onChange([...tests, parsed]);
          setMaterial("");
          setNote("");
          setResult("aprovado");
          setMonths(String(DEFAULT_PATCH_VALIDITY_MONTHS));
        }}
      >
        Registrar teste
      </Button>
    </section>
  );
}
