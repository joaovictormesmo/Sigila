import { describe, expect, it } from "vitest";
import {
  anamnesisCovers,
  appointmentClinical,
  fichaStatus,
  intakeLink,
  selectionRecommendsPatch,
  selectionRequiresAnamnesis,
  type ServiceClinical,
} from "@/lib/clinical";
import { appendSignedAnamnesis, asClientSensitive, emptyClient, vaultFromIntake } from "@/lib/crypto/records";
import { emptyAnamnesis } from "@/lib/anamnesis";
import { asPatchTests, patchTestBadge, patchTestStatus, type PatchTest } from "@/lib/patch-test";
import { sanitizeSignature, strokesToPath } from "@/lib/signature";
import { SERVICE_PRESETS } from "@/lib/services/presets";

const signature = {
  signerName: "Ana Silva",
  signedAt: "2026-06-01T15:00:00.000Z",
  path: "M10 20L30 40L31 41",
  width: 320,
  height: 160,
};

const services: ServiceClinical[] = [
  {
    id: "design",
    exigeAnamnese: false,
    validadeAnamneseMeses: null,
    recomendaTesteContato: false,
    publicSlug: "design-sobrancelha",
    variants: [{ id: "henna", name: "Com henna" }],
    addons: [{ id: "extra", name: "Henna" }],
  },
  {
    id: "micro",
    exigeAnamnese: true,
    validadeAnamneseMeses: 12,
    recomendaTesteContato: true,
    publicSlug: "micropigmentacao",
    variants: [],
    addons: [],
  },
];

function testPatch(overrides: Partial<PatchTest> = {}): PatchTest {
  return {
    id: "1",
    material: "Henna",
    performedOn: "2026-06-01",
    result: "aprovado",
    validityMonths: 6,
    note: "",
    ...overrides,
  };
}

describe("validade da anamnese", () => {
  it("cobre 12 meses e marca vencida depois", () => {
    expect(
      anamnesisCovers({
        signedAt: "2026-01-10T12:00:00.000Z",
        appointmentStart: "2026-12-10T15:00:00.000Z",
        validadeMeses: 12,
      }),
    ).toBe(true);
    expect(
      fichaStatus({
        vaultUnlocked: true,
        requires: true,
        validadeMeses: 12,
        signedAt: "2025-01-01T12:00:00.000Z",
        pendingMatch: false,
        appointmentStart: "2026-06-01T15:00:00.000Z",
      }),
    ).toBe("vencida");
  });

  it("a cada visita vale na semana do horário e pede de novo depois", () => {
    expect(
      fichaStatus({
        vaultUnlocked: true,
        requires: true,
        validadeMeses: null,
        signedAt: "2026-12-03T15:00:00.000Z",
        pendingMatch: false,
        appointmentStart: "2026-12-03T18:00:00.000Z",
      }),
    ).toBe("em_dia");
    expect(
      fichaStatus({
        vaultUnlocked: true,
        requires: true,
        validadeMeses: null,
        signedAt: "2026-11-01T15:00:00.000Z",
        pendingMatch: false,
        appointmentStart: "2026-12-03T18:00:00.000Z",
      }),
    ).toBe("pendente");
  });

  it("sem assinatura fica pendente, e com cadastro na fila espera o cofre", () => {
    expect(
      fichaStatus({
        vaultUnlocked: true,
        requires: false,
        validadeMeses: null,
        signedAt: null,
        pendingMatch: false,
        appointmentStart: "2026-12-03T18:00:00.000Z",
      }),
    ).toBeNull();
    expect(
      fichaStatus({
        vaultUnlocked: true,
        requires: true,
        validadeMeses: 12,
        signedAt: null,
        pendingMatch: false,
        appointmentStart: "2026-12-03T18:00:00.000Z",
      }),
    ).toBe("pendente");
    expect(
      fichaStatus({
        vaultUnlocked: true,
        requires: true,
        validadeMeses: 12,
        signedAt: "2026-12-01T12:00:00.000Z",
        pendingMatch: true,
        appointmentStart: "2026-12-03T18:00:00.000Z",
      }),
    ).toBe("aguardando_cofre");
    expect(
      fichaStatus({
        vaultUnlocked: false,
        requires: true,
        validadeMeses: 12,
        signedAt: "2026-12-01T12:00:00.000Z",
        pendingMatch: false,
        appointmentStart: "2026-12-03T18:00:00.000Z",
      }),
    ).toBe("pendente");
  });
});

describe("teste de contato", () => {
  it("mostra válido, vencido e reação pelo teste mais recente", () => {
    expect(patchTestStatus([], "2026-12-03").kind).toBe("nenhum");
    const valid = patchTestStatus([testPatch()], "2026-12-01");
    expect(valid.kind).toBe("valido");
    if (valid.kind === "valido") expect(patchTestBadge(valid)).toBe("Válido até 01/12/2026");
    expect(patchTestStatus([testPatch()], "2026-12-02").kind).toBe("vencido");
    expect(patchTestStatus([testPatch({ result: "reacao" })], "2026-06-02").kind).toBe("reacao");
    expect(
      patchTestStatus(
        [testPatch({ id: "old", result: "reacao", performedOn: "2026-01-01" }), testPatch({ id: "new" })],
        "2026-07-01",
      ).kind,
    ).toBe("valido");
  });

  it("henna na opção recomenda teste mesmo quando o serviço simples não pede", () => {
    expect(
      selectionRecommendsPatch(services, [{ serviceId: "design", variantId: "henna", addonIds: [] }]),
    ).toBe(true);
    expect(
      selectionRecommendsPatch(services, [{ serviceId: "design", variantId: "simples", addonIds: [] }]),
    ).toBe(false);
    expect(selectionRequiresAnamnesis(services, [{ serviceId: "micro", variantId: null, addonIds: [] }])).toBe(true);
    expect(selectionRequiresAnamnesis(services, [{ serviceId: "design", variantId: null, addonIds: [] }])).toBe(
      false,
    );
  });
});

describe("assinatura", () => {
  it("serializa o traço e recusa caminho que não é desenho", () => {
    expect(strokesToPath([[{ x: 10.2, y: 20.4 }, { x: 30, y: 40 }]])).toBe("M10 20L30 40");
    const accepted = sanitizeSignature(signature, "ana silva");
    expect(accepted.ok).toBe(true);
    const rejected = sanitizeSignature({ ...signature, path: "<script>alert(1)</script>" });
    expect(rejected.ok).toBe(false);
  });

  it("guarda a assinatura no cofre e não mexe na versão anterior", () => {
    const first = appendSignedAnamnesis(emptyClient(), {
      id: "primeira",
      anamnesis: { ...emptyAnamnesis(), herpes: "nao", consentimento: true },
      notes: "primeira",
      serviceSlug: "micropigmentacao",
      signature,
    });
    const previous = first.anamnesisHistory[0]!;
    const next = appendSignedAnamnesis(
      { ...first, anamnesis: { ...first.anamnesis, herpes: "sim" } },
      {
        id: "segunda",
        anamnesis: { ...emptyAnamnesis(), herpes: "sim", consentimento: true },
        notes: "segunda",
        serviceSlug: "",
        signature: { ...signature, signedAt: "2026-12-03T15:00:00.000Z" },
      },
    );
    expect(first.anamnesisHistory).toHaveLength(1);
    expect(next.anamnesisHistory[0]).toEqual(previous);
    expect(next.anamnesisHistory[0]?.anamnesis.herpes).toBe("nao");
    expect(next.anamnesisHistory[1]?.anamnesis.herpes).toBe("sim");
    expect(next.anamnesis.herpes).toBe("sim");
  });
});

describe("ficha antiga", () => {
  it("abre sem histórico, sem teste e sem assinatura", () => {
    const opened = asClientSensitive({
      name: "Ana",
      phone: "11988887777",
      email: "ana@example.com",
      notes: "Alergia a esmalte vermelho",
      anamnesis: { herpes: "nao" },
    });
    expect(opened.email).toBe("ana@example.com");
    expect(opened.notes).toBe("Alergia a esmalte vermelho");
    expect(opened.anamnesis.herpes).toBe("nao");
    expect(opened.anamnesisHistory).toEqual([]);
    expect(opened.patchTests).toEqual([]);
    expect(asPatchTests(undefined)).toEqual([]);
  });

  it("leva a assinatura da fila para dentro do histórico cifrado", () => {
    const client = vaultFromIntake({
      name: "Ana Silva",
      phone: "11988887777",
      notes: "",
      anamnesis: { ...emptyAnamnesis(), consentimento: true },
      signature: { ...signature, serviceSlug: "micro-labial" },
      entryId: "fila-1",
    });
    expect(client.anamnesisHistory).toHaveLength(1);
    expect(client.anamnesisHistory[0]?.serviceSlug).toBe("micro-labial");
    expect(client.anamnesisHistory[0]?.signature.path).toBe(signature.path);
    expect(intakeLink("https://sigila.vercel.app", "estudio-ana", "micro-labial")).toBe(
      "https://sigila.vercel.app/c/estudio-ana?servico=micro-labial",
    );
  });
});

describe("padrões do catálogo", () => {
  it("marca ficha e teste só nos procedimentos invasivos, sem exigir no design simples", () => {
    const invasive = ["micropigmentacao", "nanopigmentacao", "micro-labial"];
    for (const preset of SERVICE_PRESETS) {
      if (invasive.includes(preset.id)) {
        expect(preset.exigeAnamnese).toBe(true);
        expect(preset.validadeAnamneseMeses).toBe(12);
        expect(preset.recomendaTesteContato).toBe(true);
      } else {
        expect(preset.exigeAnamnese).toBe(false);
        expect(preset.validadeAnamneseMeses).toBeNull();
        expect(preset.recomendaTesteContato).toBe(false);
      }
    }
    expect(
      appointmentClinical(
        [{ id: "micro", exige_anamnese: true, validade_anamnese_meses: 6, recomenda_teste_contato: false }],
        [{ service_id: "micro", name: "Micropigmentação", kind: "service" }, { service_id: null, name: "Henna", kind: "addon" }],
        "micro",
      ),
    ).toEqual({ requiresAnamnesis: true, validadeMeses: 6, recommendsPatch: true });
  });
});
