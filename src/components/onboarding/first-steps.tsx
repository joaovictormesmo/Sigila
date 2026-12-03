"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp, profileHasVault } from "@/components/app-provider";
import { createClient } from "@/lib/supabase/client";

const COPIED_KEY = "sigila-link-copied";

export function FirstSteps() {
  const { userId, profile } = useApp();
  const [clients, setClients] = useState(0);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    setCopied(window.localStorage.getItem(COPIED_KEY) === "1");
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .eq("professional_id", userId)
      .then(({ count }) => {
        if (!cancelled) setClients(count ?? 0);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!profile?.onboarding_completed) return null;
  const link = profile.slug && origin ? `${origin}/b/${profile.slug}` : "";
  const steps = [
    { done: true, label: "Definir horários", href: "/ajustes", hint: "O expediente já foi salvo. Dá para ajustar quando quiser." },
    { done: copied, label: "Copiar o link de marcação", href: "/ajustes", hint: link || "O link aparece depois do começo." },
    { done: clients > 0, label: "Cadastrar a primeira cliente", href: "/clientes", hint: "A ficha é cifrada neste aparelho. O link de autocadastro fica em Fichas." },
    { done: profileHasVault(profile), label: "Criar a senha do cofre", href: "/comecar", hint: "Sem ela, as fichas não abrem." },
  ];
  if (steps.every((step) => step.done)) return null;

  return (
    <section className="mb-8 rounded-3xl border border-border bg-surface p-5" aria-label="Primeiros passos">
      <h2 className="font-sans font-bold tracking-tight text-xl">Primeiros passos</h2>
      <ol className="mt-4 grid gap-3">
        {steps.map((step, index) => (
          <li key={step.label} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-base">
                <span className="text-text-faint">{index + 1}. </span>
                {step.done ? "Feito · " : ""}
                {step.label}
              </p>
              <p className="text-sm text-text-secondary">{step.hint}</p>
            </div>
            {step.label.startsWith("Copiar") && link ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 font-semibold text-on-primary"
                onClick={() => {
                  void navigator.clipboard.writeText(link);
                  window.localStorage.setItem(COPIED_KEY, "1");
                  setCopied(true);
                }}
              >
                Copiar link
              </button>
            ) : (
              <Link href={step.href} className="inline-flex min-h-11 items-center text-accent underline-offset-4 hover:underline">
                Abrir
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
