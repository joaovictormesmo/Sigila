import { afterEach, describe, expect, it, vi } from "vitest";
import { manualCharge, unavailableGatewayCharge } from "@/lib/payments/gateway";
import {
  buildCloudApiRequest,
  buildWaMeLink,
  sendWhatsAppReminder,
  toWhatsAppDigits,
} from "@/lib/whatsapp/sender";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("pagamentos", () => {
  it("confirma Pix na hora e deixa fiado pendente", () => {
    expect(manualCharge({
      amountCents: 5000,
      description: "Manicure",
      method: "pix",
      externalReference: "pag-1",
    }).status).toBe("pago");

    const fiado = manualCharge({
      amountCents: 5000,
      description: "Manicure",
      method: "fiado",
      externalReference: "pag-1",
    });
    expect(fiado.status).toBe("pendente");
    expect(fiado.gatewayRef).toBe("manual:pag-1");
  });

  it("não chama Asaas nem Mercado Pago nesta versão", async () => {
    expect(unavailableGatewayCharge("asaas", true).status).toBe("nao_configurado");
    expect(unavailableGatewayCharge("mercadopago", false).message).toMatch(/não está configurado/i);
  });
});

describe("whatsapp", () => {
  it("monta o link wa.me com DDI 55", () => {
    expect(toWhatsAppDigits("(11) 98888-7777")).toBe("5511988887777");
    const link = buildWaMeLink("11988887777", "Olá, Ana");
    expect(link.startsWith("https://wa.me/5511988887777?text=")).toBe(true);
    expect(decodeURIComponent(link.split("text=")[1])).toBe("Olá, Ana");
  });

  it("cai no link quando a Cloud API não está configurada", async () => {
    const result = await sendWhatsAppReminder(
      { toPhone: "11988887777", body: "Lembrete" },
      { token: "", phoneNumberId: "" },
    );
    expect(result.provider).toBe("wa_me");
    expect(result.status).toBe("link_gerado");
  });

  it("usa o formato oficial da Cloud API quando há token", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    const result = await sendWhatsAppReminder(
      { toPhone: "11988887777", body: "Lembrete" },
      { token: "test-token", phoneNumberId: "123", graphVersion: "v22.0" },
    );
    expect(result.status).toBe("enviado");
    expect(result.provider).toBe("cloud_api");
    const request = buildCloudApiRequest({
      phoneNumberId: "123",
      token: "test-token",
      toDigits: "5511988887777",
      body: "Lembrete",
      version: "v22.0",
    });
    expect(fetchMock).toHaveBeenCalledWith(request.url, expect.objectContaining({ method: "POST" }));
    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(body.messaging_product).toBe("whatsapp");
    expect(body.to).toBe("5511988887777");
    expect(body.text.body).toBe("Lembrete");
  });
});
