"use client";

import { useSearchParams } from "next/navigation";
import { isAccountDeletedQuery } from "@/lib/account/confirmation";

/** Aviso depois de apagar a conta. A query não muda o resto da home. */
export function AccountDeletedNotice() {
  const params = useSearchParams();
  if (!isAccountDeletedQuery(params.get("conta") ?? undefined)) return null;

  return (
    <div className="border-b border-border bg-surface">
      <p className="mx-auto max-w-5xl px-4 py-4 text-base leading-7 text-text-primary" role="status">
        Conta apagada. O login, a agenda, o financeiro e as fichas foram removidos.
      </p>
    </div>
  );
}
