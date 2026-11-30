"use client";

import { AREAS } from "@/components/landing/data";

export function Areas({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <section className="lp-areas" aria-label="Áreas do Sigila" id="agenda">
      <p className="lp-areas-label">ÁREAS</p>
      <div className="lp-area-grid">
        {AREAS.map((area) => (
          <button key={area.id} type="button" className="lp-area" onClick={() => onOpen(area.id)}>
            <span className="lp-area-tile">{area.title.slice(0, 1)}</span>
            <strong>{area.title}</strong>
            <p>{area.text}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
