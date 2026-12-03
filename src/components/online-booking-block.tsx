"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Button } from "@/components/ui";
import { blockOnlineBooking, listBookingBlocks, unblockOnlineBooking } from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { hashBookingPhone } from "@/lib/privacy/phone-hash";
import { createClient } from "@/lib/supabase/client";

type BlockRow = { id: string; phone_hash: string };

export function OnlineBookingBlock({
  phone,
  blocks,
  onChange,
}: {
  phone: string;
  blocks?: BlockRow[];
  onChange?: () => void;
}) {
  const { userId } = useApp();
  const [own, setOwn] = useState<BlockRow[]>(blocks ?? []);
  const [hash, setHash] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (blocks) setOwn(blocks);
  }, [blocks]);

  useEffect(() => {
    if (blocks || !userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void listBookingBlocks(supabase, userId)
      .then((rows) => {
        if (!cancelled) setOwn(rows);
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [blocks, userId]);

  useEffect(() => {
    let cancelled = false;
    void hashBookingPhone(phone).then((value) => {
      if (!cancelled) setHash(value);
    });
    return () => {
      cancelled = true;
    };
  }, [phone]);

  if (!hash) return null;
  const current = own.find((row) => row.phone_hash === hash);

  return (
    <div className="grid gap-1">
      <Button
        type="button"
        variant={current ? "secondary" : "ghost"}
        disabled={busy}
        onClick={() => void toggle(current)}
      >
        {current ? "Liberar reserva online" : "Bloquear reserva online"}
      </Button>
      <p className="text-xs leading-5 text-ink-soft">
        {current
          ? "No link público, a mensagem pede para falar no WhatsApp. Você ainda marca na agenda."
          : "Ela continua podendo ser marcada por você na agenda."}
      </p>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );

  async function toggle(row: BlockRow | undefined) {
    if (!userId || !hash) return;
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    try {
      if (row) {
        await unblockOnlineBooking(supabase, row.id);
        setOwn((currentRows) => currentRows.filter((item) => item.id !== row.id));
      } else {
        const saved = await blockOnlineBooking(supabase, userId, hash);
        setOwn((currentRows) => [...currentRows.filter((item) => item.phone_hash !== hash), saved]);
      }
      onChange?.();
    } catch (caught) {
      setError(humanizeError(caught));
    } finally {
      setBusy(false);
    }
  }
}
