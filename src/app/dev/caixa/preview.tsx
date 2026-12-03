"use client";

import { useState } from "react";
import { CheckoutSheet } from "@/components/checkout-sheet";
import { RetouchReminders } from "@/components/retouch-reminders";
import { NoShowHint, StatusPill } from "@/components/status-pill";
import { Card } from "@/components/ui";

const CARDS = [
  { time: "09:00 – 10:00", name: "Ana Lima", service: "Design de sobrancelha", price: "R$ 45,00", status: "agendado", misses: 2 },
  { time: "11:00 – 13:00", name: "Bia Souza", service: "Micropigmentação", price: "R$ 450,00", status: "concluido", misses: 0, pay: "Pago no Pix" },
  { time: "14:00 – 15:00", name: "Clara Dias", service: "Lash lifting", price: "R$ 140,00", status: "faltou", misses: 0 },
  { time: "16:00 – 17:00", name: "Duda Reis", service: "Limpeza de pele", price: "R$ 120,00", status: "cancelado", misses: 0 },
];

export function DevCaixa({ sheet }: { sheet: boolean }) {
  const [open, setOpen] = useState(sheet);
  return (
    <main className="mx-auto grid max-w-xl gap-4 px-4 py-8">
      <header>
        <h1 className="font-sans text-3xl font-bold tracking-tight">Agenda</h1>
        <p className="mt-1 text-sm text-ink-soft">Quinta-feira, 3 de dezembro</p>
      </header>
      {CARDS.map((card) => (
        <Card key={card.name}>
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            <span>{card.time}</span>
            <StatusPill status={card.status} />
          </div>
          <h2 className="font-sans text-2xl font-bold tracking-tight">{card.name}</h2>
          <NoShowHint count={card.misses} />
          <p className="text-sm text-ink-soft">
            {card.service} · {card.price}
          </p>
          {card.pay ? <p className="text-sm font-medium">{card.pay}</p> : null}
          {card.status === "agendado" ? (
            <button
              type="button"
              className="mt-3 inline-flex min-h-11 items-center rounded-[40px] bg-primary px-4 font-semibold text-on-primary"
              onClick={() => setOpen(true)}
            >
              Concluir e receber
            </button>
          ) : null}
        </Card>
      ))}
      <RetouchReminders
        previewItems={[
          {
            id: "ana",
            name: "Ana Lima",
            phone: "11988887777",
            serviceName: "Micropigmentação",
            dueOn: "2026-12-01",
            waLink: "https://wa.me/5511988887777?text=retoque",
          },
        ]}
      />
      <CheckoutSheet
        open={open}
        clientName="Ana Lima"
        serviceName="Micropigmentação"
        booked={[
          { name: "Micropigmentação", priceCents: 45000 },
          { name: "Design de sobrancelha", priceCents: 4500 },
        ]}
        baseCents={49500}
        addons={[{ id: "henna", name: "Henna", priceCents: 2500 }]}
        phone="11988887777"
        businessName="Estúdio Ana"
        onClose={() => setOpen(false)}
        onConfirm={async () => {}}
      />
    </main>
  );
}
