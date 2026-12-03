import { describe, expect, it } from "vitest";
import { BUFFER_CHOICES, DEFAULT_CANCELLATION_POLICY } from "@/lib/booking/policy";
import { readManageTokenFromHash, reorderIds, servicePublicUrl } from "@/lib/booking/selection";
import { SERVICE_CATEGORIES } from "@/lib/booking/categories";
import { SERVICE_PRESETS, presetsMissing } from "@/lib/services/presets";
import { buildBookingConfirmation } from "@/lib/whatsapp/sender";

describe("sugestões organizadas", () => {
  it("traz categoria, respiro e as opções pedidas sem apagar nome já cadastrado", () => {
    const design = SERVICE_PRESETS.find((preset) => preset.name === "Design de sobrancelha");
    const micro = SERVICE_PRESETS.find((preset) => preset.name === "Micropigmentação");
    const labial = SERVICE_PRESETS.find((preset) => preset.name === "Micro labial");
    expect(design?.category).toBe("Sobrancelhas");
    expect(design?.bufferMinutes).toBe(10);
    expect(design?.variants.map((variant) => variant.name)).toEqual(["Simples", "Com henna"]);
    expect(design?.addons.map((addon) => addon.extraMinutes)).toEqual([15]);
    expect(micro?.variants.map((variant) => variant.name)).toEqual(["Fio a fio", "Shadow"]);
    expect(labial?.category).toBe("Lábios");
    expect(labial?.addons[0]?.name).toBe("Hidratação labial");
    expect(labial?.addons[0]?.extraMinutes).toBe(10);

    for (const preset of SERVICE_PRESETS) {
      expect(SERVICE_CATEGORIES).toContain(preset.category);
      expect(BUFFER_CHOICES).toContain(preset.bufferMinutes);
      expect(preset.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }

    const missing = presetsMissing(["Design de sobrancelha", "Micropigmentação"], SERVICE_PRESETS);
    expect(missing.map((preset) => preset.name)).not.toContain("Design de sobrancelha");
    expect(missing.map((preset) => preset.name)).toContain("Nanopigmentação");
  });
});

describe("link e ordem", () => {
  it("monta o link direto do serviço e lê o token do hash", () => {
    expect(servicePublicUrl("https://sigila.vercel.app/", "ana", "micro-labial")).toBe(
      "https://sigila.vercel.app/b/ana?servico=micro-labial",
    );
    expect(readManageTokenFromHash("#abc123abc123abc123abc123")).toBe("abc123abc123abc123abc123");
    expect(readManageTokenFromHash("#curto")).toBe("");
    expect(readManageTokenFromHash("#tem espaço no token aqui mesmo")).toBe("");
  });

  it("troca a ordem só dentro da lista pedida", () => {
    expect(reorderIds(["a", "b", "c"], "b", -1)).toEqual([
      { id: "b", sortOrder: 0 },
      { id: "a", sortOrder: 10 },
      { id: "c", sortOrder: 20 },
    ]);
    expect(reorderIds(["a"], "a", 1)).toBeNull();
  });
});

describe("mensagem de confirmação", () => {
  it("leva a política e o link de remarcar, sem pedir e-mail", () => {
    const text = buildBookingConfirmation({
      businessName: "Estúdio Ana",
      clientName: "Lia",
      whenLabel: "segunda-feira, 07 de dezembro às 10:00",
      lines: ["Design de sobrancelha · Simples", "Henna"],
      totalLabel: "R$ 70,00",
      durationLabel: "55 min",
      policy: DEFAULT_CANCELLATION_POLICY,
      manageUrl: "https://sigila.vercel.app/b/ana/r#abc123abc123abc123abc123",
    });
    expect(text).toContain(DEFAULT_CANCELLATION_POLICY);
    expect(text).toContain("https://sigila.vercel.app/b/ana/r#abc123abc123abc123abc123");
    expect(text).toContain("Design de sobrancelha · Simples");
    expect(text.toLowerCase()).not.toContain("e-mail");
    expect(text).not.toContain("/c/");
  });

  it("inclui o link da ficha quando o procedimento pede anamnese", () => {
    const text = buildBookingConfirmation({
      businessName: "Estúdio Ana",
      clientName: "Lia",
      whenLabel: "quinta-feira, 03 de dezembro às 10:00",
      lines: ["Micropigmentação"],
      totalLabel: "R$ 450,00",
      durationLabel: "2 h",
      policy: "",
      manageUrl: "https://sigila.vercel.app/b/ana/r#abc123abc123abc123abc123",
      intakeUrl: "https://sigila.vercel.app/c/ana?servico=micropigmentacao",
    });
    expect(text).toContain("https://sigila.vercel.app/c/ana?servico=micropigmentacao");
    expect(text.toLowerCase()).not.toContain("frase");
  });
});
