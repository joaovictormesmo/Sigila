import { describe, expect, it } from "vitest";
import {
  canCheckout,
  chargedCents,
  checkoutSpeech,
  paymentLines,
  paymentSummaryLabel,
  planCheckout,
  quoteCheckout,
  type CashLine,
  type Settlement,
} from "@/lib/checkout/calc";
import { listReceivables, receivablesTotal, sumRevenue } from "@/lib/finance/calc";
import { bookingAllowed, hashBookingPhone } from "@/lib/privacy/phone-hash";
import { previousNoShowCount, retouchReminders, type RetouchVisit } from "@/lib/retention/retouch";
import { SERVICE_PRESETS, presetsMissing } from "@/lib/services/presets";
import { buildRetouchInvite, buildThankYouMessage } from "@/lib/whatsapp/sender";

const open: Settlement = {
  status: "agendado",
  checkedOutAt: null,
  payments: [{ status: "pendente", method: null, amountCents: 45000 }],
};

function visit(partial: Partial<RetouchVisit> & Pick<RetouchVisit, "id" | "startsOn" | "status">): RetouchVisit {
  return {
    clientId: "ana",
    phoneKey: "5511988887777",
    serviceId: "micro",
    serviceName: "Micropigmentação",
    retouchDays: 30,
    ...partial,
  };
}

describe("checkout", () => {
  it("soma extra e desconto em reais, e divide o restante em fiado", () => {
    const quote = quoteCheckout({
      baseCents: 45000,
      extraCents: 2500,
      discountMode: "reais",
      discountCents: 1500,
    });
    expect(quote).toEqual({ ok: true, subtotalCents: 47500, discountCents: 1500, totalCents: 46000 });
    if (!quote.ok) return;

    const lines = paymentLines({
      totalCents: quote.totalCents,
      choice: "parcial",
      partialMethod: "pix",
      receivedCents: 20000,
      note: "Extra: Henna",
    });
    expect(lines.ok).toBe(true);
    if (!lines.ok) return;
    expect(lines.lines).toEqual([
      { amountCents: 20000, method: "pix", status: "pago", note: "Extra: Henna" },
      { amountCents: 26000, method: "fiado", status: "pendente", note: "Extra: Henna" },
    ]);

    const plan = planCheckout(open, lines.lines);
    expect(plan).toEqual({ ok: true, recorded: lines.lines });
    if (!plan.ok) return;
    expect(chargedCents(plan.recorded)).toBe(46000);
    expect(plan.recorded.reduce((sum, line) => sum + line.amountCents, 0)).toBe(quote.totalCents);

    const finance = plan.recorded.map((line, index) => ({
      id: String(index),
      appointmentId: "a",
      amountCents: line.amountCents,
      status: line.status,
      method: line.method,
      paidAt: line.status === "pago" ? "2026-11-05T15:00:00.000Z" : null,
    }));
    expect(sumRevenue(finance, 2026, 11)).toBe(20000);
    expect(receivablesTotal(finance)).toBe(26000);
    expect(listReceivables(finance).map((item) => item.method)).toEqual(["fiado"]);
    expect(paymentSummaryLabel(plan.recorded)).toBe("Parcial + fiado");
  });

  it("aplica percentual inteiro e não deixa o desconto passar do total", () => {
    expect(
      quoteCheckout({ baseCents: 333, extraCents: 0, discountMode: "percent", discountPercent: 10 }),
    ).toMatchObject({ ok: true, discountCents: 33, totalCents: 300 });
    expect(
      quoteCheckout({ baseCents: 10000, extraCents: 500, discountMode: "reais", discountCents: 20000 }),
    ).toEqual({ ok: false, reason: "desconto_invalido" });
    expect(
      quoteCheckout({ baseCents: 10000, extraCents: 0, discountMode: "percent", discountPercent: 10.5 }),
    ).toEqual({ ok: false, reason: "percentual_invalido" });
  });

  it("não lança o caixa de novo e descarta o placeholder", () => {
    const lines: CashLine[] = [{ amountCents: 45000, method: "pix", status: "pago", note: null }];
    const first = planCheckout(open, lines);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.recorded).toHaveLength(1);
    expect(first.recorded.some((line) => line.method === "pix" && line.amountCents === 45000)).toBe(true);

    const again = planCheckout(
      {
        status: "concluido",
        checkedOutAt: "2026-12-03T15:00:00.000Z",
        payments: first.recorded,
      },
      lines,
    );
    expect(again).toEqual({ ok: false, reason: "ja_recebido" });
    expect(canCheckout({ status: "agendado", checkedOutAt: null, payments: [{ status: "pago", method: "pix", amountCents: 45000 }] })).toBe(
      false,
    );
    expect(canCheckout({ status: "faltou", checkedOutAt: null, payments: [] })).toBe(false);
    expect(paymentSummaryLabel([{ status: "pago", method: "pix", amountCents: 45000 }])).toBe("Pago no Pix");
    expect(paymentSummaryLabel([{ status: "pendente", method: "fiado", amountCents: 45000 }])).toBe("Fiado (a receber)");
    expect(paymentSummaryLabel([{ status: "pago", method: "cartao", amountCents: 1 }])).toBe("Pago no cartão");
    expect(paymentSummaryLabel([{ status: "pago", method: "dinheiro", amountCents: 1 }])).toBe("Pago em dinheiro");
  });

  it("recusa parcial que não deixa saldo", () => {
    expect(
      paymentLines({ totalCents: 1000, choice: "parcial", partialMethod: "dinheiro", receivedCents: 1000, note: null }),
    ).toEqual({ ok: false, reason: "parcial_invalido" });
    expect(paymentLines({ totalCents: 0, choice: "fiado", note: null })).toEqual({ ok: false, reason: "fiado_zerado" });
  });
});

describe("faltas", () => {
  it("não conta falta como receita nem como retoque", () => {
    const visits = [
      visit({ id: "falta", startsOn: "2026-01-01", status: "faltou" }),
      visit({ id: "feito", startsOn: "2026-01-01", status: "concluido" }),
    ];
    expect(previousNoShowCount(visits, { id: "feito", clientId: "ana", phoneKey: "5511988887777" })).toBe(1);
    expect(previousNoShowCount(visits, { id: "falta", clientId: "ana", phoneKey: null })).toBe(0);
    expect(
      previousNoShowCount(
        [{ id: "solta", clientId: null, phoneKey: null, status: "faltou" }],
        { clientId: null, phoneKey: null },
      ),
    ).toBe(0);

    const reminders = retouchReminders({ today: "2026-01-31", visits, dismissedIds: new Set() });
    expect(reminders.map((item) => item.appointmentId)).toEqual(["feito"]);

    expect(
      sumRevenue(
        [
          {
            id: "p",
            appointmentId: "falta",
            amountCents: 45000,
            status: "cancelado",
            method: null,
            paidAt: null,
          },
        ],
        2026,
        1,
      ),
    ).toBe(0);
    expect(canCheckout({ status: "faltou", checkedOutAt: null, payments: [{ status: "cancelado", method: null, amountCents: 45000 }] })).toBe(
      false,
    );
  });
});

describe("retoque", () => {
  it("abre na data, respeita a folga e some se já existe volta", () => {
    const done = visit({ id: "feito", startsOn: "2026-01-01", status: "concluido", retouchDays: 30 });
    expect(retouchReminders({ today: "2026-01-30", visits: [done], dismissedIds: new Set() })).toEqual([]);
    expect(retouchReminders({ today: "2026-01-31", visits: [done], dismissedIds: new Set() })).toMatchObject([
      { appointmentId: "feito", dueOn: "2026-01-31" },
    ]);
    expect(retouchReminders({ today: "2026-03-02", visits: [done], dismissedIds: new Set() })).toHaveLength(1);
    expect(retouchReminders({ today: "2026-03-03", visits: [done], dismissedIds: new Set() })).toEqual([]);

    const withReturn = [
      done,
      visit({ id: "volta", startsOn: "2026-02-10", status: "agendado", retouchDays: null }),
    ];
    expect(retouchReminders({ today: "2026-02-01", visits: withReturn, dismissedIds: new Set() })).toEqual([]);

    const cancelledReturn = [
      done,
      visit({ id: "desmarcada", startsOn: "2026-02-10", status: "cancelado", retouchDays: null }),
      visit({ id: "outra-falta", startsOn: "2026-02-12", status: "faltou", retouchDays: null }),
    ];
    expect(retouchReminders({ today: "2026-02-01", visits: cancelledReturn, dismissedIds: new Set() })).toHaveLength(1);
    expect(
      retouchReminders({ today: "2026-02-01", visits: [done], dismissedIds: new Set(["feito"]) }),
    ).toEqual([]);
  });

  it("fica com o atendimento mais recente do mesmo serviço", () => {
    const reminders = retouchReminders({
      today: "2026-03-15",
      dismissedIds: new Set(),
      visits: [
        visit({ id: "antigo", startsOn: "2026-01-20", status: "concluido" }),
        visit({ id: "recente", startsOn: "2026-02-10", status: "concluido" }),
      ],
    });
    expect(reminders.map((item) => item.appointmentId)).toEqual(["recente"]);
  });

  it("sugere dias só no preset novo e não reescreve nome que já existe", () => {
    expect(SERVICE_PRESETS.find((preset) => preset.id === "micropigmentacao")?.retouchDays).toBe(30);
    expect(SERVICE_PRESETS.find((preset) => preset.id === "nanopigmentacao")?.retouchDays).toBe(30);
    expect(SERVICE_PRESETS.find((preset) => preset.id === "micro-labial")?.retouchDays).toBe(30);
    expect(SERVICE_PRESETS.find((preset) => preset.id === "design-sobrancelha")?.retouchDays).toBe(21);
    expect(SERVICE_PRESETS.find((preset) => preset.id === "lash-lifting")?.retouchDays).toBe(21);
    expect(SERVICE_PRESETS.find((preset) => preset.id === "limpeza-pele")?.retouchDays).toBeNull();
    const missing = presetsMissing(["Micropigmentação"], SERVICE_PRESETS);
    expect(missing.some((preset) => preset.name === "Micropigmentação")).toBe(false);
    expect(missing.find((preset) => preset.id === "design-sobrancelha")?.retouchDays).toBe(21);
  });
});

describe("reserva online", () => {
  it("bloqueia o link e deixa a agenda manual livre, sem guardar o telefone", async () => {
    const hash = await hashBookingPhone("(11) 98888-7777");
    const same = await hashBookingPhone("5511988887777");
    expect(hash).toBe(same);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toBe("5511988887777");
    expect(bookingAllowed("online", hash ?? "", [hash ?? ""])).toBe(false);
    expect(bookingAllowed("manual", hash ?? "", [hash ?? ""])).toBe(true);
    expect(bookingAllowed("online", "b".repeat(64), [hash ?? ""])).toBe(true);
    expect(bookingAllowed("online", "curto", [])).toBe(false);
  });
});

describe("mensagens", () => {
  it("monta agradecimento e convite de retoque sem frase-senha", () => {
    const thanks = buildThankYouMessage({
      clientName: "Ana",
      businessName: "Estúdio Ana",
      serviceName: "Micropigmentação",
      totalLabel: "R$ 450,00",
      paymentLabel: checkoutSpeech("Pago no Pix"),
    });
    const invite = buildRetouchInvite({
      clientName: "Ana",
      businessName: "Estúdio Ana",
      serviceName: "Micropigmentação",
      url: "https://sigila.vercel.app/b/estudio-ana?servico=micropigmentacao",
    });
    expect(thanks).toContain("recebido no Pix");
    expect(thanks.toLowerCase()).not.toContain("frase");
    expect(invite).toContain("/b/estudio-ana?servico=micropigmentacao");
    expect(invite.toLowerCase()).not.toContain("bloque");
  });
});
