"use client";

import { useEffect, useState } from "react";
import { ManageBookingFlow } from "@/components/booking/manage-flow";
import { Logo } from "@/components/logo";
import { Banner, Skeleton } from "@/components/ui";
import { parseManagedBooking, type ManagedBooking } from "@/lib/booking/public";
import { readManageTokenFromHash } from "@/lib/booking/selection";
import { fetchManagedBooking } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";

export function ManageBookingScreen({ slug }: { slug: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [booking, setBooking] = useState<ManagedBooking | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = readManageTokenFromHash(window.location.hash);
    setToken(next);
    if (!next) {
      setMissing(true);
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setError(SUPABASE_SETUP_MESSAGE);
      return;
    }
    let cancelled = false;
    void fetchManagedBooking(supabase, slug, next)
      .then((data) => {
        if (cancelled) return;
        const parsed = parseManagedBooking(data);
        if (!parsed) {
          setMissing(true);
          return;
        }
        setBooking(parsed);
        document.title = `Reserva · ${parsed.businessName}`;
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (error && !booking) {
    return (
      <main className="mx-auto max-w-lg px-5 py-10">
        <Logo />
        <div className="mt-6">
          <Banner tone="danger">{error}</Banner>
        </div>
      </main>
    );
  }
  if (missing) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16">
        <Logo />
        <h1 className="mt-6 font-sans text-4xl font-bold tracking-tight">Link incompleto</h1>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Abra o link inteiro que chegou na confirmação, inclusive o trecho depois do #.
        </p>
      </main>
    );
  }
  if (!booking || !token) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16">
        <Logo />
        <div className="mt-6 grid gap-3" aria-busy="true" aria-label="Abrindo a reserva">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-28" />
        </div>
      </main>
    );
  }

  return <ManageBookingFlow slug={slug} token={token} booking={booking} />;
}
