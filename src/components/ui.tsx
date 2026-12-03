"use client";

import { useEffect } from "react";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const control =
  "min-h-11 w-full rounded-lg border border-line bg-well px-3 py-2 text-base text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-text-faint disabled:cursor-not-allowed aria-[invalid=true]:border-danger";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint ? <span className="text-xs leading-5 text-ink-soft">{hint}</span> : null}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(control, props.className)} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(control, "min-h-28 resize-y", props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(control, props.className)} />;
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  const styles = {
    primary: "border border-[#8E4D2C] bg-primary text-white hover:bg-primary-hover",
    secondary:
      "border border-[rgba(125,96,74,0.28)] bg-surface text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.78),0_4px_8px_rgba(42,34,28,0.08)] hover:bg-[#F8F4EE]",
    danger:
      "border border-[#8E3A30] bg-[#B54A3A] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_8px_rgba(42,34,28,0.12)] hover:bg-[#9A3E32]",
    ghost: "border border-transparent bg-transparent text-accent hover:bg-fill",
  }[variant];
  return (
    <button
      {...props}
      className={cx(
        "press inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-base font-semibold transition-[transform,background-color,box-shadow,color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:transform-none disabled:shadow-none",
        styles,
        className,
      )}
    />
  );
}

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("rounded-2xl border border-border bg-surface p-5 shadow-sm", className)}>
      {children}
    </section>
  );
}

export function PageHeader({
  eyebrow,
  title,
  lede,
  action,
}: {
  eyebrow?: string;
  title: string;
  lede?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? (
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-clay-deep">{eyebrow}</p>
        ) : null}
        <h1 className="font-sans text-2xl font-bold tracking-tight text-ink md:text-3xl">{title}</h1>
        {lede ? <p className="mt-2 max-w-2xl text-base leading-7 text-ink-soft">{lede}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Banner({
  tone = "info",
  children,
}: {
  tone?: "info" | "warn" | "danger";
  children: React.ReactNode;
}) {
  const styles = {
    info: "border-[#B86F47] bg-accent-soft text-accent-ink",
    warn: "border-warning bg-warning-soft text-warning",
    danger: "border-[#B54A3A] bg-danger-soft text-danger",
  }[tone];
  return (
    <div
      className={cx(
        "rounded-2xl border-2 px-4 py-3 text-sm leading-6 shadow-[inset_2px_2px_5px_rgba(42,34,28,0.08),inset_-1px_-1px_2px_rgba(255,255,255,0.7)]",
        styles,
      )}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-4 py-10 text-center shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/svg/icon-symbol.svg" alt="" width={40} height={40} className="mx-auto mb-3" />
      <p className="font-sans text-xl font-semibold tracking-tight">{title}</p>
      {children ? <div className="mt-2 text-base leading-7 text-ink-soft">{children}</div> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("skeleton rounded-2xl", className)} aria-hidden="true" />;
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-tinta/55 px-0 pt-[env(safe-area-inset-top)] sm:place-items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className="max-h-[min(92dvh,calc(100dvh-env(safe-area-inset-top)))] w-full max-w-lg overflow-auto rounded-t-3xl border border-border bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lg sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="dialog-title" className="font-sans text-2xl font-bold leading-snug tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-text-secondary hover:text-text-primary"
          >
            Fechar
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function ExampleBadge() {
  return (
    <span className="rounded-full border border-warning/30 bg-warn-bg px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-warn shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
      Exemplo
    </span>
  );
}
