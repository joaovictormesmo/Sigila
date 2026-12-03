"use client";

import {
  ANAMNESIS_QUESTIONS,
  SKIN_TYPES,
  type Anamnesis,
  type AnamnesisQuestion,
  type YesNo,
} from "@/lib/anamnesis";
import { TextInput } from "@/components/ui";

function Pill({
  pressed,
  disabled,
  children,
  onClick,
}: {
  pressed: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-11 min-w-14 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors ${
        pressed
          ? "bg-primary text-on-primary"
          : "border border-border bg-surface text-text-primary"
      } disabled:opacity-50`}
    >
      {children}
    </button>
  );
}

function setAnswer(value: Anamnesis, question: AnamnesisQuestion, next: YesNo): Anamnesis {
  const updated: Anamnesis = { ...value, [question.key]: next };
  if (question.detailKey && next !== "sim") updated[question.detailKey] = "";
  return updated;
}

export function AnamnesisFields({
  value,
  onChange,
  disabled,
  consentLabel,
  hideConsent = false,
}: {
  value: Anamnesis;
  onChange: (next: Anamnesis) => void;
  disabled?: boolean;
  consentLabel: string;
  hideConsent?: boolean;
}) {
  return (
    <fieldset className="grid min-w-0 gap-3 border-0 p-0" disabled={disabled}>
      <legend className="mb-1 text-sm font-medium">Anamnese</legend>
      <p className="text-sm leading-6 text-ink-soft">
        Toque em Sim ou Não. O que ficar em branco não foi perguntado. Dá para desmarcar tocando de novo.
      </p>
      {ANAMNESIS_QUESTIONS.map((question) => {
        const answer = value[question.key];
        return (
          <div key={question.key} className="rounded-2xl border border-border bg-well p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{question.label}</p>
                {question.hint ? <p className="text-xs leading-5 text-ink-soft">{question.hint}</p> : null}
              </div>
              <div className="flex gap-2" role="group" aria-label={question.label}>
                <Pill
                  pressed={answer === "sim"}
                  disabled={disabled}
                  onClick={() => onChange(setAnswer(value, question, answer === "sim" ? "" : "sim"))}
                >
                  Sim
                </Pill>
                <Pill
                  pressed={answer === "nao"}
                  disabled={disabled}
                  onClick={() => onChange(setAnswer(value, question, answer === "nao" ? "" : "nao"))}
                >
                  Não
                </Pill>
              </div>
            </div>
            {question.detailKey && answer === "sim" ? (
              <label className="mt-3 grid gap-1.5 text-sm">
                <span className="font-medium">{question.detailLabel}</span>
                <TextInput
                  value={value[question.detailKey]}
                  maxLength={80}
                  disabled={disabled}
                  onChange={(event) =>
                    onChange({ ...value, [question.detailKey!]: event.target.value.slice(0, 80) })
                  }
                />
              </label>
            ) : null}
          </div>
        );
      })}
      <div>
        <p className="text-sm font-medium">Tipo de pele</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Tipo de pele">
          {SKIN_TYPES.map((skin) => (
            <Pill
              key={skin.value}
              pressed={value.tipoPele === skin.value}
              disabled={disabled}
              onClick={() =>
                onChange({ ...value, tipoPele: value.tipoPele === skin.value ? "" : skin.value })
              }
            >
              {skin.label}
            </Pill>
          ))}
        </div>
      </div>
      {hideConsent ? null : (
        <label className="flex min-h-11 items-start gap-3 rounded-2xl border border-border bg-well p-3 text-sm leading-6">
          <input
            type="checkbox"
            className="mt-1"
            checked={value.consentimento}
            disabled={disabled}
            onChange={(event) => onChange({ ...value, consentimento: event.target.checked })}
          />
          <span>{consentLabel}</span>
        </label>
      )}
    </fieldset>
  );
}

export function AnamnesisSummary({
  lines,
  email,
  notes,
}: {
  lines: string[];
  email?: string;
  notes?: string;
}) {
  const extra = notes?.trim() ?? "";
  const savedEmail = email?.trim() ?? "";
  if (lines.length === 0 && !extra && !savedEmail) return null;
  return (
    <div className="rounded-2xl border border-border bg-well p-4">
      <h3 className="font-sans text-lg font-bold tracking-tight">Leitura rápida</h3>
      {lines.length > 0 ? (
        <ul className="mt-2 grid gap-1 text-sm leading-6">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-soft">Anamnese ainda em branco.</p>
      )}
      {extra ? <p className="mt-3 text-sm leading-6">Observações: {extra}</p> : null}
      {savedEmail ? <p className="mt-2 text-sm leading-6">E-mail já cadastrado: {savedEmail}</p> : null}
    </div>
  );
}
