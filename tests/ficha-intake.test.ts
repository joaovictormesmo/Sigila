import { describe, expect, it } from "vitest";
import { anamnesisSummary, asAnamnesis, emptyAnamnesis } from "@/lib/anamnesis";
import { asClientSensitive } from "@/lib/crypto/records";
import { sanitizeIntake } from "@/lib/intake/payload";
import { strokesToPath } from "@/lib/signature";
import { presetsMissing, SERVICE_PRESETS } from "@/lib/services/presets";
import { buildIntakeInvite, buildWaShareLink } from "@/lib/whatsapp/sender";

describe("anamnese", () => {
  it("abre ficha antiga sem anamnese e sem perder e-mail", () => {
    const opened = asClientSensitive({
      name: "Ana",
      phone: "11988887777",
      email: "ana@example.com",
      notes: "Alergia a esmalte vermelho",
    });
    expect(opened.email).toBe("ana@example.com");
    expect(opened.notes).toBe("Alergia a esmalte vermelho");
    expect(opened.anamnesis).toEqual(emptyAnamnesis());
    expect(opened.anamnesisHistory).toEqual([]);
    expect(opened.patchTests).toEqual([]);
  });

  it("resume só o que foi respondido e esconde o detalhe se a resposta não for sim", () => {
    const value = asAnamnesis({
      alergias: "sim",
      alergiasQual: "henna",
      herpes: "nao",
      gestante: "talvez",
      tipoPele: "mista",
      consentimento: true,
      procedimentosAnteriores: "nao",
      procedimentosQual: "não deve aparecer",
    });
    expect(value.procedimentosQual).toBe("");
    expect(value.gestante).toBe("");
    expect(anamnesisSummary(value)).toEqual([
      "Alergias: sim — henna",
      "Herpes labial: não",
      "Procedimento anterior na região: não",
      "Tipo de pele: Mista",
      "Cliente ciente do registro",
    ]);
  });
});

describe("autocadastro", () => {
  it("exige ciência, aviso, telefone e assinatura, e não leva e-mail", () => {
    const anamnesis = { ...emptyAnamnesis(), consentimento: true, herpes: "sim" as const };
    const signature = {
      signerName: "Bia",
      signedAt: "2026-12-03T15:04:00.000Z",
      path: strokesToPath([
        [
          { x: 12, y: 40 },
          { x: 80, y: 42 },
        ],
      ]),
      width: 300,
      height: 160,
    };
    const rejected = sanitizeIntake({
      name: "Bia",
      phone: "11988887777",
      notes: "",
      anamnesis,
      lgpd: false,
      signature,
    });
    expect(rejected.ok).toBe(false);

    const accepted = sanitizeIntake({
      name: "  Bia  ",
      phone: "(11) 98888-7777",
      notes: " chega atrasada ",
      anamnesis,
      lgpd: true,
      signature,
    });
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.value.name).toBe("Bia");
    expect(accepted.value.phone).toBe("(11) 98888-7777");
    expect(accepted.value.anamnesis.herpes).toBe("sim");
    expect(accepted.value.lgpd).toBe(true);
    expect(accepted.value).not.toHaveProperty("email");
  });

  it("monta o convite sem número de destino e sem frase-senha", () => {
    const url = "https://sigila.vercel.app/c/estudio-ana";
    const text = buildIntakeInvite({ businessName: "Estúdio Ana", url });
    const link = buildWaShareLink(text);
    expect(text).toContain(url);
    expect(text.toLowerCase()).not.toContain("frase");
    expect(link.startsWith("https://wa.me/?text=")).toBe(true);
    expect(link).not.toMatch(/wa\.me\/55/);
  });
});

describe("serviços sugeridos", () => {
  it("não duplica nome igual, mesmo com acento ou maiúscula", () => {
    const missing = presetsMissing(
      ["micropigmentação", "Design de sobrancelha"],
      SERVICE_PRESETS,
    );
    const names = missing.map((preset) => preset.name);
    expect(names).not.toContain("Micropigmentação");
    expect(names).not.toContain("Design de sobrancelha");
    expect(names).toContain("Micro labial");
    expect(names).toContain("Nanopigmentação");
  });
});
