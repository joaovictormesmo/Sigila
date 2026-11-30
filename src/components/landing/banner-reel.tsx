"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { IconArrow } from "@/components/landing/icons";

const SLIDES = [
  {
    chip: "Cofre",
    title: "A ficha não precisa ficar legível.",
    text: "A frase-senha vira a chave no seu navegador. Sem ela, anamnese e fotos não abrem. Não existe recuperação.",
    href: "/cadastro",
    cta: "Abrir o cofre",
    left: ["Nome cifrado", "Foto cifrada"],
    right: ["Chave só nesta aba", "Servidor vê o pacote"],
  },
  {
    chip: "Dois caixas",
    title: "O serviço não se mistura com a casa.",
    text: "Receita, material e fiado ficam de um lado. Pró-labore, contas e a meta do mês ficam do outro.",
    href: "#caixa",
    cta: "Ver o caixa",
    left: ["Pix R$ 80", "Material R$ 8"],
    right: ["Aluguel", "Reserva R$ 420"],
  },
];

export function BannerReel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % SLIDES.length), 7000);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <div
      className="lp-reel"
      aria-roledescription="carrossel"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {SLIDES.map((slide, slideIndex) => (
        <div key={slide.title} className="lp-reel-slide" data-on={slideIndex === index} aria-hidden={slideIndex !== index}>
          <section className="lp-banner" id={slideIndex === 1 ? "caixa" : "notas"}>
            <div className="lp-banner-side" data-side="left">
              {slide.left.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <div className="lp-banner-copy">
              <p className="lp-chip">
                <strong>{slide.chip}</strong>
              </p>
              <h2>{slide.title}</h2>
              <p>{slide.text}</p>
              <div className="lp-banner-actions">
                {slide.href.startsWith("#") ? (
                  <a href={slide.href} className="lp-press lp-btn lp-btn-primary">
                    {slide.cta} <IconArrow />
                  </a>
                ) : (
                  <Link href={slide.href} className="lp-press lp-btn lp-btn-primary">
                    {slide.cta} <IconArrow />
                  </Link>
                )}
                <Link href="/privacidade" className="lp-press lp-btn lp-btn-ghost">
                  Privacidade
                </Link>
              </div>
            </div>
            <div className="lp-banner-side" data-side="right">
              {slide.right.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </section>
        </div>
      ))}
      <div className="lp-dots-nav" role="group" aria-label="Escolher banner">
        {SLIDES.map((slide, slideIndex) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`banner ${slideIndex + 1}`}
            aria-pressed={slideIndex === index}
            onClick={() => setIndex(slideIndex)}
          />
        ))}
      </div>
    </div>
  );
}
