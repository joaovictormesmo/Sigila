"use client";

import { useState } from "react";
import { useToast } from "@/components/motion/toast";
import { Banner } from "@/components/ui";
import { humanizeError } from "@/lib/errors";
import { SUPPORT_EMAIL } from "@/lib/landing/content";
import type { PlanId } from "@/lib/plans/config";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";

export function WaitlistForm({ plan }: { plan: Extract<PlanId, "pro" | "studio"> }) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const label = plan === "pro" ? "Entrar na lista de espera do Pro" : "Entrar na lista de espera";

  if (done) {
    return (
      <Banner>
        Anotamos seu e-mail. Quando a cobrança {plan === "pro" ? "do Pro" : "do Studio"} abrir, avisamos você. Sem
        cartão agora.
      </Banner>
    );
  }

  return (
    <form
      className="grid gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        const supabase = createClient();
        if (!supabase) {
          setError(`${SUPABASE_SETUP_MESSAGE} Se preferir, escreva para ${SUPPORT_EMAIL}.`);
          setBusy(false);
          return;
        }
        const { error: rpcError } = await supabase.rpc("join_waitlist", {
          p_email: email.trim(),
          p_plan: plan,
          p_source: "precos",
        });
        if (rpcError) {
          setError(humanizeError(rpcError));
          setBusy(false);
          return;
        }
        setDone(true);
        setBusy(false);
        toast(
          plan === "pro"
            ? "E-mail anotado. Avisamos quando a cobrança do Pro abrir."
            : "E-mail anotado. Avisamos quando a cobrança do Studio abrir.",
        );
      }}
    >
      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">Seu e-mail</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="min-h-11 w-full rounded-xl border border-line bg-background px-3 text-base text-ink"
        />
      </label>
      {error ? <p className="text-sm leading-6 text-danger">{error}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-4 text-base font-semibold text-on-primary transition-colors duration-200 hover:bg-primary-hover disabled:opacity-50"
      >
        {busy ? "Anotando…" : label}
      </button>
    </form>
  );
}
