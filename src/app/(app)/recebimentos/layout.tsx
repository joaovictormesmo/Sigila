"use client";

import { ReadOnlyFeature } from "@/components/plan/gates";

export default function RecebimentosLayout({ children }: { children: React.ReactNode }) {
  return <ReadOnlyFeature feature="recebimentos">{children}</ReadOnlyFeature>;
}
