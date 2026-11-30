"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Areas } from "@/components/landing/areas";
import { BannerReel } from "@/components/landing/banner-reel";
import { areaToTab, Catalog } from "@/components/landing/catalog";
import { LandingShell } from "@/components/landing/shell";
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
        <BannerReel />
        <Areas
          onOpen={(id) => {
            const tab = areaToTab(id);
            setAreaToken(tab ?? id);
            document.getElementById("painel")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
        <CatalogBridge areaToken={areaToken} focusToken={focusToken} inputRef={inputRef} />
        <footer className="lp-legal">
          <span>Sigila</span>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos</Link>
          <span>Fuso de Brasília · valores em real</span>
        </footer>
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
