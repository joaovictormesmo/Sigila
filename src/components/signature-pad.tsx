"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { strokesToPath, type ClientSignature, type SignatureDraft } from "@/lib/signature";
import { formatDateTime } from "@/lib/time";

type Point = { x: number; y: number };

export function SignaturePad({
  disabled,
  onChange,
}: {
  disabled?: boolean;
  onChange: (draft: SignatureDraft | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const drawing = useRef(false);

  function paint() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const rect = canvas.getBoundingClientRect();
    context.clearRect(0, 0, rect.width, rect.height);
    context.lineWidth = 2.25;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = getComputedStyle(canvas).color || "#f1ece6";
    for (const stroke of strokes.current) {
      if (stroke.length === 0) continue;
      context.beginPath();
      context.moveTo(stroke[0]!.x, stroke[0]!.y);
      const rest = stroke.slice(1);
      const points = rest.length > 0 ? rest : [stroke[0]!];
      for (const point of points) context.lineTo(point.x, point.y);
      context.stroke();
    }
  }

  function fit() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const context = canvas.getContext("2d");
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint();
  }

  useEffect(() => {
    fit();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => fit());
    observer.observe(canvas);
    return () => observer.disconnect();
    // O quadro só precisa medir de novo quando o tamanho muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function emit() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const path = strokesToPath(strokes.current);
    if (!path) {
      onChange(null);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    onChange({
      path,
      width: Math.max(1, Math.round(rect.width)),
      height: Math.max(1, Math.round(rect.height)),
    });
  }

  function pointFrom(event: React.PointerEvent<HTMLCanvasElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(rect.width, Math.max(0, event.clientX - rect.left)),
      y: Math.min(rect.height, Math.max(0, event.clientY - rect.top)),
    };
  }

  function clear() {
    strokes.current = [];
    drawing.current = false;
    paint();
    onChange(null);
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">Assinatura da cliente</p>
        <Button type="button" variant="ghost" disabled={disabled} onClick={clear}>
          Limpar
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        aria-label="Quadro para assinar"
        className="mt-2 h-40 w-full touch-none rounded-2xl border border-line bg-well text-text-primary"
        onPointerDown={(event) => {
          if (disabled) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drawing.current = true;
          strokes.current = [...strokes.current, [pointFrom(event)]];
          paint();
        }}
        onPointerMove={(event) => {
          if (!drawing.current || disabled) return;
          const stroke = strokes.current[strokes.current.length - 1];
          if (!stroke) return;
          const next = pointFrom(event);
          const last = stroke[stroke.length - 1];
          if (last && Math.hypot(next.x - last.x, next.y - last.y) < 1.5) return;
          stroke.push(next);
          paint();
        }}
        onPointerUp={() => {
          if (!drawing.current) return;
          drawing.current = false;
          emit();
        }}
        onPointerCancel={() => {
          drawing.current = false;
          emit();
        }}
      />
      <p className="mt-2 text-xs leading-5 text-ink-soft">Use o dedo ou o mouse. Limpar apaga e deixa assinar de novo.</p>
    </div>
  );
}

export function SignatureMark({ signature }: { signature: ClientSignature }) {
  return (
    <figure>
      <svg
        viewBox={`0 0 ${signature.width} ${signature.height}`}
        className="h-28 w-full rounded-2xl border border-line bg-well text-text-primary"
        role="img"
        aria-label={`Assinatura de ${signature.signerName}`}
      >
        <path
          d={signature.path}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <figcaption className="mt-2 text-sm leading-6 text-ink-soft">
        {signature.signerName} · {formatDateTime(signature.signedAt)}
      </figcaption>
    </figure>
  );
}

export function SignatureCapture({
  signerName,
  onSignerName,
  consent,
  onConsent,
  consentLabel,
  disabled,
  onDraft,
}: {
  signerName: string;
  onSignerName: (value: string) => void;
  consent: boolean;
  onConsent: (value: boolean) => void;
  consentLabel: string;
  disabled?: boolean;
  onDraft: (draft: SignatureDraft | null) => void;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="grid gap-3 rounded-3xl border border-line bg-card p-4" aria-label="Assinatura da cliente">
      <Field label="Nome completo">
        <TextInput
          required
          autoComplete="name"
          maxLength={80}
          disabled={disabled}
          value={signerName}
          onChange={(event) => onSignerName(event.target.value)}
        />
      </Field>
      <SignaturePad disabled={disabled} onChange={onDraft} />
      <p className="text-sm text-ink-soft">Data e hora: {formatDateTime(now.toISOString())}</p>
      <label className="flex min-h-11 items-start gap-3 text-sm leading-6">
        <input
          type="checkbox"
          className="mt-1"
          checked={consent}
          disabled={disabled}
          onChange={(event) => onConsent(event.target.checked)}
        />
        <span>{consentLabel}</span>
      </label>
    </section>
  );
}

export function SignatureHandoff({
  open,
  signerName,
  onSignerName,
  consent,
  onConsent,
  consentLabel,
  onDraft,
  onClose,
  onDone,
  ready,
}: {
  open: boolean;
  signerName: string;
  onSignerName: (value: string) => void;
  consent: boolean;
  onConsent: (value: boolean) => void;
  consentLabel: string;
  onDraft: (draft: SignatureDraft | null) => void;
  onClose: () => void;
  onDone: () => void;
  ready: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-background px-5 py-8">
      <div className="mx-auto grid max-w-lg gap-4">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-clay-deep">Assinatura da cliente</p>
        <h2 className="font-sans text-4xl font-bold tracking-tight">Pode assinar</h2>
        <p className="text-base leading-7 text-ink-soft">
          Só esta tela fica visível. Quando terminar, devolva o celular.
        </p>
        <SignatureCapture
          signerName={signerName}
          onSignerName={onSignerName}
          consent={consent}
          onConsent={onConsent}
          consentLabel={consentLabel}
          onDraft={onDraft}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={!ready} onClick={onDone}>
            Pronto, devolver
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Voltar
          </Button>
        </div>
      </div>
    </div>
  );
}
