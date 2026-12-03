"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Field, Modal, Select, TextInput, cx } from "@/components/ui";
import {
  checkoutSpeech,
  paymentLines,
  paymentSummaryLabel,
  quoteCheckout,
  type CashLine,
  type CashMethod,
} from "@/lib/checkout/calc";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { buildThankYouMessage, buildWaMeLink } from "@/lib/whatsapp/sender";

export type CheckoutAddon = { id: string; name: string; priceCents: number };
export type CheckoutBookedLine = { name: string; priceCents: number };

const REASONS: Record<string, string> = {
  extra_invalido: "Diga o nome e o valor do extra.",
  desconto_invalido: "O desconto não pode passar do total.",
  percentual_invalido: "Use um percentual inteiro, de 0 a 100.",
  parcial_invalido: "No dividido, o valor de agora fica entre zero e o total.",
  fiado_zerado: "Fiado precisa de um valor.",
  valor_invalido: "Confira o valor.",
  checkout_invalido: "Confira a forma de pagamento.",
};

type Choice = CashMethod | "parcial";

export function CheckoutSheet({
  open,
  clientName,
  serviceName,
  booked,
  baseCents,
  addons,
  phone,
  businessName,
  busy = false,
  serverError = null,
  onClose,
  onConfirm,
}: {
  open: boolean;
  clientName: string;
  serviceName: string;
  booked: CheckoutBookedLine[];
  baseCents: number;
  addons: CheckoutAddon[];
  phone: string;
  businessName: string;
  busy?: boolean;
  serverError?: string | null;
  onClose: () => void;
  onConfirm: (draft: { lines: CashLine[]; totalCents: number; label: string }) => Promise<void>;
}) {
  const [extraMode, setExtraMode] = useState<"none" | "catalog" | "custom">("none");
  const [addonId, setAddonId] = useState(addons[0]?.id ?? "");
  const [customName, setCustomName] = useState("");
  const [customValue, setCustomValue] = useState("");
  const [discountMode, setDiscountMode] = useState<"none" | "reais" | "percent">("none");
  const [discountValue, setDiscountValue] = useState("");
  const [choice, setChoice] = useState<Choice>("pix");
  const [partialMethod, setPartialMethod] = useState<Exclude<CashMethod, "fiado">>("pix");
  const [received, setReceived] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [done, setDone] = useState<{ totalCents: number; label: string; waLink: string | null } | null>(null);

  useEffect(() => {
    if (!open) return;
    setExtraMode("none");
    setAddonId(addons[0]?.id ?? "");
    setCustomName("");
    setCustomValue("");
    setDiscountMode("none");
    setDiscountValue("");
    setChoice("pix");
    setPartialMethod("pix");
    setReceived("");
    setLocalError(null);
    setDone(null);
    // O array de extras muda de identidade a cada render. Só zera ao abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const extra = useMemo(() => {
    if (extraMode === "none") return { cents: 0, name: null as string | null, error: null as string | null };
    if (extraMode === "catalog") {
      const addon = addons.find((item) => item.id === addonId);
      if (!addon) return { cents: 0, name: null, error: "Escolha o extra." };
      return { cents: addon.priceCents, name: addon.name, error: null };
    }
    const cents = parseBRLToCents(customValue);
    if (!customName.trim() || cents === null) return { cents: 0, name: null, error: REASONS.extra_invalido };
    return { cents, name: customName.trim(), error: null };
  }, [addonId, addons, customName, customValue, extraMode]);

  const discount = useMemo(() => {
    if (discountMode === "none") return { mode: "none" as const, cents: 0, percent: 0, error: null as string | null };
    if (discountMode === "percent") {
      if (!/^\d+$/.test(discountValue.trim())) return { mode: "percent" as const, cents: 0, percent: 0, error: REASONS.percentual_invalido };
      return { mode: "percent" as const, cents: 0, percent: Number(discountValue), error: null };
    }
    const cents = parseBRLToCents(discountValue);
    if (cents === null) return { mode: "reais" as const, cents: 0, percent: 0, error: REASONS.desconto_invalido };
    return { mode: "reais" as const, cents, percent: 0, error: null };
  }, [discountMode, discountValue]);

  const quote = quoteCheckout({
    baseCents,
    extraCents: extra.error ? 0 : extra.cents,
    discountMode: discount.error ? "none" : discount.mode,
    discountCents: discount.cents,
    discountPercent: discount.percent,
  });

  const totalCents = quote.ok ? quote.totalCents : baseCents;
  const note = extra.name
    ? `Extra: ${extra.name}${quote.ok && quote.discountCents > 0 ? ` · desconto ${formatBRL(quote.discountCents)}` : ""}`
    : quote.ok && quote.discountCents > 0
      ? `Desconto ${formatBRL(quote.discountCents)}`
      : null;

  return (
    <Modal open={open} title={done ? "Recebido" : "Concluir e receber"} onClose={onClose}>
      {done ? (
        <div className="grid gap-4">
          <p className="text-sm text-ink-soft">{clientName}</p>
          <p className="font-sans text-3xl font-bold tracking-tight">{formatBRL(done.totalCents)}</p>
          <p className="text-sm">{done.label}</p>
          {done.waLink ? (
            <a
              className="inline-flex min-h-11 items-center justify-center rounded-[40px] bg-primary px-4 font-semibold text-on-primary"
              href={done.waLink}
              target="_blank"
              rel="noreferrer"
            >
              Enviar agradecimento / resumo no WhatsApp
            </a>
          ) : (
            <p className="text-sm text-ink-soft">Esta ficha não tem WhatsApp para o agradecimento.</p>
          )}
          <Button type="button" variant="secondary" onClick={onClose}>
            Fechar
          </Button>
        </div>
      ) : (
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div>
            <p className="text-sm text-ink-soft">{clientName}</p>
            <ul className="mt-3 grid gap-2">
              {booked.map((line) => (
                <li key={line.name} className="flex items-baseline justify-between gap-3 text-sm">
                  <span>{line.name}</span>
                  <span className="text-ink-soft">{formatBRL(line.priceCents)}</span>
                </li>
              ))}
            </ul>
          </div>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Extra vendido na hora</legend>
            <Segment
              value={extraMode}
              options={[
                ["none", "Nenhum"],
                ["catalog", "Do catálogo"],
                ["custom", "Avulso"],
              ] as const}
              onChange={setExtraMode}
            />
            {extraMode === "catalog" ? (
              addons.length === 0 ? (
                <p className="text-sm text-ink-soft">Este serviço não tem extra no catálogo. Use avulso.</p>
              ) : (
                <Select value={addonId} onChange={(event) => setAddonId(event.target.value)}>
                  {addons.map((addon) => (
                    <option key={addon.id} value={addon.id}>
                      {addon.name} · {formatBRL(addon.priceCents)}
                    </option>
                  ))}
                </Select>
              )
            ) : null}
            {extraMode === "custom" ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Nome">
                  <TextInput value={customName} onChange={(event) => setCustomName(event.target.value)} />
                </Field>
                <Field label="Valor">
                  <TextInput inputMode="decimal" placeholder="20,00" value={customValue} onChange={(event) => setCustomValue(event.target.value)} />
                </Field>
              </div>
            ) : null}
          </fieldset>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Desconto</legend>
            <Segment
              value={discountMode}
              options={[
                ["none", "Sem"],
                ["reais", "R$"],
                ["percent", "%"],
              ] as const}
              onChange={setDiscountMode}
            />
            {discountMode !== "none" ? (
              <TextInput
                inputMode={discountMode === "percent" ? "numeric" : "decimal"}
                placeholder={discountMode === "percent" ? "10" : "15,00"}
                aria-label={discountMode === "percent" ? "Percentual de desconto" : "Desconto em reais"}
                value={discountValue}
                onChange={(event) => setDiscountValue(event.target.value)}
              />
            ) : null}
          </fieldset>

          <div className="rounded-2xl border border-border px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-ink-soft">Total</span>
              <span className="font-sans text-3xl font-bold tracking-tight">{formatBRL(totalCents)}</span>
            </div>
            {quote.ok && quote.discountCents > 0 ? (
              <p className="mt-1 text-xs text-ink-soft">Desconto {formatBRL(quote.discountCents)}</p>
            ) : null}
          </div>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Pagamento</legend>
            {(
              [
                ["pix", "Pix"],
                ["cartao", "Cartão"],
                ["dinheiro", "Dinheiro"],
                ["fiado", "Fiado (a receber)"],
                ["parcial", "Parcial / dividido"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={choice === value}
                onClick={() => setChoice(value)}
                className={cx(
                  "min-h-11 rounded-2xl border px-4 text-left text-sm font-semibold",
                  choice === value ? "border-sage bg-accent-soft text-ink" : "border-border bg-surface",
                )}
              >
                {label}
              </button>
            ))}
          </fieldset>

          {choice === "parcial" ? (
            <div className="grid gap-2">
              <Field label="Recebido agora">
                <TextInput inputMode="decimal" placeholder="100,00" value={received} onChange={(event) => setReceived(event.target.value)} />
              </Field>
              <Segment
                value={partialMethod}
                options={[
                  ["pix", "Pix"],
                  ["cartao", "Cartão"],
                  ["dinheiro", "Dinheiro"],
                ] as const}
                onChange={setPartialMethod}
              />
              {quote.ok ? (
                <p className="text-sm text-ink-soft">
                  O restante fica em fiado, para receber depois.
                </p>
              ) : null}
            </div>
          ) : null}

          {localError || serverError ? (
            <p className="text-sm text-danger" role="alert">
              {localError || serverError}
            </p>
          ) : null}

          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Lançando…" : "Concluir e receber"}
          </Button>
        </form>
      )}
    </Modal>
  );

  async function submit() {
    setLocalError(null);
    if (extra.error || discount.error || !quote.ok) {
      setLocalError(extra.error || discount.error || REASONS[quote.ok ? "" : quote.reason] || "Confira os valores.");
      return;
    }
    const receivedCents = parseBRLToCents(received) ?? 0;
    const built = paymentLines({
      totalCents: quote.totalCents,
      choice,
      partialMethod,
      receivedCents,
      note,
    });
    if (!built.ok) {
      setLocalError(REASONS[built.reason] ?? "Confira a forma de pagamento.");
      return;
    }
    const label = paymentSummaryLabel(built.lines) ?? "Recebido";
    try {
      await onConfirm({ lines: built.lines, totalCents: quote.totalCents, label });
      const message = buildThankYouMessage({
        clientName,
        businessName,
        serviceName,
        totalLabel: formatBRL(quote.totalCents),
        paymentLabel: checkoutSpeech(label),
      });
      setDone({
        totalCents: quote.totalCents,
        label,
        waLink: phone.trim() ? buildWaMeLink(phone, message) : null,
      });
    } catch (caught) {
      setLocalError(caught instanceof Error ? caught.message : "Não foi possível lançar.");
    }
  }
}

function Segment<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" className="flex flex-wrap gap-2">
      {options.map(([option, label]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cx(
            "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold",
            value === option ? "border-transparent bg-primary text-on-primary" : "border-border bg-surface",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
