"use client";

import { useRef, useState } from "react";
import { Areas } from "@/components/landing/areas";
import { areaToTab, Catalog } from "@/components/landing/catalog";
import { LandingFooter } from "@/components/landing/footer";
import { LandingShell } from "@/components/landing/shell";
import { PricingTable } from "@/components/pricing/pricing-table";
import { Stage } from "@/components/landing/stage";
import "./landing.css";

export function LandingExperience() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focusToken, setFocusToken] = useState(0);
  const [areaToken, setAreaToken] = useState<string | null>(null);

  function focusSearch() {
    document.getElementById("painel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => inputRef.current?.focus(), 250);
    setFocusToken((value) => value + 1);
  }

  return (
    <LandingShell onSearch={focusSearch}>
      <div className="lp-sections">
        <Stage />
        <Areas
          onOpen={(id) => {
            const tab = areaToTab(id);
            setAreaToken(tab ?? id);
            document.getElementById("painel")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <CatalogBridge areaToken={areaToken} focusToken={focusToken} inputRef={inputRef} />
        <section id="planos" aria-label="Planos">
          <p className="lp-eyebrow">PLANOS</p>
          <h2 className="mt-1 mb-4 text-2xl font-semibold tracking-tight">14 dias de Pro, sem cartão.</h2>
          <PricingTable />
          <p className="mt-4 text-sm text-text-secondary">
            <a href="/demo" className="underline">
              Ver a prévia sem criar conta
            </a>
          </p>
        </section>
        <LandingFooter />
      </div>
    </LandingShell>
  );
}

function CatalogBridge({
  areaToken,
  focusToken,
  inputRef,
}: {
  areaToken: string | null;
  focusToken: number;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return <Catalog key={areaToken ?? "todos"} focusToken={focusToken} inputRef={inputRef} initialTab={areaToTab(areaToken ?? "") ?? "todos"} />;
}
