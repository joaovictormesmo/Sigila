"use client";

import { ReadOnlyFeature } from "@/components/plan/gates";

export default function FinanceiroLayout({ children }: { children: React.ReactNode }) {
  return <ReadOnlyFeature feature="financeiro">{children}</ReadOnlyFeature>;
}
