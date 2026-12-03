"use client";

import { useEffect, useState } from "react";
import { PublicBookingFlow } from "@/components/booking/public-flow";
import { Logo } from "@/components/logo";
import { Banner, Skeleton } from "@/components/ui";
import { parsePublicStudio, type PublicStudio } from "@/lib/booking/public";
import { fetchPublicProfessional } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";

export function BookingScreen({ slug, serviceSlug }: { slug: string; serviceSlug?: string | null }) {
  const [studio, setStudio] = useState<PublicStudio | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setError(SUPABASE_SETUP_MESSAGE);
      return;
    }
    let cancelled = false;
    void fetchPublicProfessional(supabase, slug)
      .then((data) => {
        if (cancelled) return;
        const parsed = parsePublicStudio(data);
        if (!parsed) {
          setMissing(true);
          return;
        }
        setStudio(parsed);
        document.title = `Agendar · ${parsed.businessName}`;
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error && !studio) {
    return (
      <main className="mx-auto max-w-lg px-5 py-10">
        <Logo />
        <h1 className="mt-6 font-sans text-3xl font-bold tracking-tight">Não foi possível abrir o link</h1>
        <div className="mt-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      </main>
    );
  }
  if (missing) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16">
        <Logo />
        <h1 className="mt-6 font-sans text-4xl font-bold tracking-tight">Link indisponível</h1>
        <p className="mt-2 text-sm text-ink-soft">Este estúdio não está recebendo agendamentos.</p>
      </main>
    );
  }
  if (!studio) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16">
        <Logo />
        <div className="mt-6 grid gap-3" aria-busy="true" aria-label="Carregando horários">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      </main>
    );
  }

  return <PublicBookingFlow slug={slug} studio={studio} serviceSlug={serviceSlug} />;
}
