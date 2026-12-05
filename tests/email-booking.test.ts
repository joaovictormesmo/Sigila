import { describe, expect, it } from "vitest";
import { clientGivenName } from "@/lib/booking/given-name";
import { manageTokenHash } from "@/lib/booking/token";
import { parsePublicBookingPayload } from "@/lib/booking/public-payload";
import { isNotificationEmail, resolveNoticeRecipient } from "@/lib/email/address";
import { buildBookingNotice, formatNoticeWhen } from "@/lib/email/notice";
import { DEFAULT_EMAIL_FROM, sendBookingNotice } from "@/lib/email/send";
import { PUBLIC_ACTION_WINDOW_MS, takeRateLimit } from "@/lib/http/rate-limit";

const AGENDA = "https://sigila.vercel.app/agenda";

describe("primeiro nome", () => {
  it("fica só com o primeiro token e recusa telefone ou e-mail", () => {
    expect(clientGivenName("  Ana   Maria Souza ")).toBe("Ana");
    expect(clientGivenName("joão")).toBe("joão");
    expect(clientGivenName("Maria-Clara Souza")).toBe("Maria-Clara");
    expect(clientGivenName("D'Ávila Costa")).toBe("D'Ávila");
    expect(clientGivenName("11999998888")).toBeNull();
    expect(clientGivenName("ana@estudio.com")).toBeNull();
    expect(clientGivenName("A")).toBeNull();
    expect(clientGivenName("Ana2")).toBeNull();
    expect(clientGivenName("")).toBeNull();
    expect(clientGivenName("a".repeat(41))).toBeNull();
  });
});

describe("horário do aviso", () => {
  it("escreve o dia no fuso de São Paulo", () => {
    expect(formatNoticeWhen("2026-12-04T17:00:00.000Z")).toBe("sexta, 04/12 às 14:00");
    expect(formatNoticeWhen("2026-12-05T17:00:00.000Z")).toBe("sábado, 05/12 às 14:00");
    expect(formatNoticeWhen("2026-12-06T17:00:00.000Z", "America/Sao_Paulo")).toBe("domingo, 06/12 às 14:00");
  });
});

describe("conteúdo do e-mail", () => {
  it("monta a reserva com nome, serviço, horário e o link da agenda", () => {
    const notice = buildBookingNotice({
      kind: "criada",
      givenName: "Ana Maria",
      services: ["Micropigmentação", "Hidratação labial"],
      whenLabel: "sexta, 05/12 às 14:00",
      agendaUrl: AGENDA,
    });
    expect(notice.subject).toBe("Nova reserva: Ana · Micropigmentação e Hidratação labial");
    expect(notice.text).toContain("Ana agendou Micropigmentação e Hidratação labial para sexta, 05/12 às 14:00.");
    expect(notice.text).not.toContain("Maria");
    expect(notice.text).toContain(AGENDA);
    expect(notice.html).toContain("https://sigila.vercel.app/agenda");
    expect(notice.html).toContain("#EAE3D9");
    expect(notice.html).toContain("#F6F1EA");
    expect(notice.html).toContain("#A85F3B");
    expect(notice.html).toContain("#2A221C");
    expect(notice.html).toContain("Ver na agenda");
    expect(notice.text).not.toContain("<");
  });

  it("avisa cancelamento e remarcação sem vazar um telefone no nome", () => {
    const cancelled = buildBookingNotice({
      kind: "cancelada",
      givenName: "Ana",
      services: ["Micropigmentação"],
      whenLabel: "sexta, 05/12 às 14:00",
      agendaUrl: AGENDA,
    });
    expect(cancelled.subject).toBe("Reserva cancelada: Ana · Micropigmentação");
    expect(cancelled.text).toContain("Ana cancelou Micropigmentação de sexta, 05/12 às 14:00.");

    const moved = buildBookingNotice({
      kind: "remarcada",
      givenName: "Ana",
      services: ["Micropigmentação"],
      whenLabel: "sexta, 05/12 às 14:00",
      previousWhenLabel: "quinta, 04/12 às 10:00",
      agendaUrl: AGENDA,
    });
    expect(moved.text).toContain("Ana remarcou Micropigmentação para sexta, 05/12 às 14:00.");
    expect(moved.text).toContain("O horário anterior era quinta, 04/12 às 10:00.");

    const unnamed = buildBookingNotice({
      kind: "criada",
      givenName: "11988887777",
      services: ["Micropigmentação"],
      whenLabel: "sexta, 05/12 às 14:00",
      agendaUrl: AGENDA,
    });
    expect(unnamed.text).toContain("Uma cliente agendou Micropigmentação para sexta, 05/12 às 14:00.");
    expect(unnamed.text).not.toContain("11988887777");
    expect(unnamed.html).not.toContain("11988887777");
  });

  it("escapa HTML vindo do nome do serviço", () => {
    const notice = buildBookingNotice({
      kind: "criada",
      givenName: "Ana",
      services: ["<script>alert(1)</script>"],
      whenLabel: "sexta, 05/12 às 14:00",
      agendaUrl: AGENDA,
    });
    expect(notice.html).toContain("&lt;script&gt;");
    expect(notice.html).not.toContain("<script>");
  });
});

describe("destinatário", () => {
  it("usa o e-mail dos avisos e, se faltar, o da conta", () => {
    expect(
      resolveNoticeRecipient({
        notify: true,
        notificationEmail: "sala@estudio.com",
        accountEmail: "conta@estudio.com",
      }),
    ).toBe("sala@estudio.com");
    expect(
      resolveNoticeRecipient({
        notify: true,
        notificationEmail: "não é e-mail",
        accountEmail: "conta@estudio.com",
      }),
    ).toBe("conta@estudio.com");
    expect(
      resolveNoticeRecipient({
        notify: false,
        notificationEmail: "sala@estudio.com",
        accountEmail: "conta@estudio.com",
      }),
    ).toBeNull();
    expect(isNotificationEmail("sala@estudio.com")).toBe(true);
    expect(isNotificationEmail("sala")).toBe(false);
  });

  it("não deixa o pedido público escolher o destinatário", () => {
    const parsed = parsePublicBookingPayload({
      slug: "ana",
      startsAt: "2026-12-04T17:00:00.000Z",
      items: [{ serviceId: "11111111-1111-4111-8111-111111111111", variantId: null, addonIds: [] }],
      ciphertextB64: "abcdefghij",
      ivB64: "iv",
      wrappedKeyB64: "wrapped",
      phoneHash: "ab".repeat(32),
      givenName: "Ana Maria",
      to: "atacante@example.com",
      email: "atacante@example.com",
    });
    expect(parsed?.givenName).toBe("Ana");
    expect(parsed && "to" in parsed).toBe(false);
    expect(parsed && "email" in parsed).toBe(false);
  });
});

describe("envio", () => {
  it("pula quando RESEND_API_KEY não existe e não chama o transporte", async () => {
    let called = false;
    const result = await sendBookingNotice(
      { to: "sala@estudio.com", subject: "Nova reserva", html: "<p>Oi</p>", text: "Oi" },
      {
        env: {},
        transport: async () => {
          called = true;
          return { error: null };
        },
      },
    );
    expect(result).toBe("skipped");
    expect(called).toBe(false);
  });

  it("usa o remetente de teste quando EMAIL_FROM falta", async () => {
    let from = "";
    const result = await sendBookingNotice(
      { to: "sala@estudio.com", subject: "Nova reserva", html: "<p>Oi</p>", text: "Oi" },
      {
        env: { RESEND_API_KEY: "re_test" },
        transport: async (message) => {
          from = message.from;
          return { error: null };
        },
      },
    );
    expect(result).toBe("sent");
    expect(from).toBe(DEFAULT_EMAIL_FROM);
  });
});

describe("limite do link público", () => {
  it("segura a 21ª tentativa na mesma janela", () => {
    const buckets = new Map<string, number[]>();
    const start = 1_700_000_000_000;
    for (let index = 0; index < 20; index += 1) {
      expect(takeRateLimit(buckets, "criar:1.2.3.4", start + index, 20, PUBLIC_ACTION_WINDOW_MS)).toBe(true);
    }
    expect(takeRateLimit(buckets, "criar:1.2.3.4", start + 21, 20, PUBLIC_ACTION_WINDOW_MS)).toBe(false);
    expect(takeRateLimit(buckets, "criar:9.9.9.9", start + 21, 20, PUBLIC_ACTION_WINDOW_MS)).toBe(true);
    expect(
      takeRateLimit(buckets, "criar:1.2.3.4", start + PUBLIC_ACTION_WINDOW_MS + 22, 20, PUBLIC_ACTION_WINDOW_MS),
    ).toBe(true);
  });
});

describe("token da reserva", () => {
  it("bate com o sha256 em hex do Postgres", () => {
    expect(manageTokenHash("hello")).toBe("2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
  });
});
