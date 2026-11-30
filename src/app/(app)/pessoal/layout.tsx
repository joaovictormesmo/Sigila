"use client";

import { ReadOnlyFeature } from "@/components/plan/gates";

export default function PessoalLayout({ children }: { children: React.ReactNode }) {
  return <ReadOnlyFeature feature="pessoal">{children}</ReadOnlyFeature>;
}
