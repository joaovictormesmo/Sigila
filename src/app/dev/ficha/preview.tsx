"use client";

import { useState } from "react";
import { FichaAgendaNote } from "@/components/ficha-note";
import { PatchTestSection } from "@/components/patch-test-section";
import { SignatureCapture, SignatureMark } from "@/components/signature-pad";
import { Card } from "@/components/ui";
import { buildFichaRequest, buildWaMeLink } from "@/lib/whatsapp/sender";
import { formatShortDate, type PatchTest } from "@/lib/patch-test";
import { sanitizeSignature, type ClientSignature, type SignatureDraft } from "@/lib/signature";
import { todayInputValue } from "@/lib/time";

const SAMPLE: PatchTest = {
  id: "amostra",
  material: "Henna",
  performedOn: "2026-06-03",
  result: "aprovado",
  validityMonths: 6,
  note: "",
};

export function DevFicha() {
  const [signerName, setSignerName] = useState("Lia Souza");
  const [consent, setConsent] = useState(true);
  const [draft, setDraft] = useState<SignatureDraft | null>(null);
  const [saved, setSaved] = useState<ClientSignature | null>(null);
  const [tests, setTests] = useState<PatchTest[]>([SAMPLE]);
  const today = todayInputValue();
  const message = buildFichaRequest({
    clientName: "Lia Souza",
    businessName: "Estúdio Ana",
    url: "https://sigila.vercel.app/c/estudio-ana",
  });

  return (
    <main className="mx-auto grid max-w-lg gap-6 px-5 py-8">
      <p className="text-xs text-ink-soft">Prévia local. Nada é gravado e nada sai do navegador.</p>
      <section>
        <h1 className="font-sans text-4xl font-bold tracking-tight">Assinatura</h1>
        <div className="mt-4">
          <SignatureCapture
            signerName={signerName}
            onSignerName={setSignerName}
            consent={consent}
            onConsent={setConsent}
            consentLabel="Estou ciente e autorizo o registro destas informações para o meu atendimento."
            onDraft={setDraft}
          />
        </div>
        <button
          type="button"
          className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-accent"
          onClick={() => {
            if (!draft) return;
            const parsed = sanitizeSignature({ ...draft, signerName, signedAt: new Date().toISOString() }, signerName);
            if (parsed.ok) setSaved(parsed.value);
          }}
        >
          Guardar o traço nesta prévia
        </button>
        {saved ? (
          <div className="mt-4">
            <SignatureMark signature={saved} />
          </div>
        ) : null}
      </section>
      <PatchTestSection tests={tests} today={today} onChange={setTests} />
      <p className="text-xs text-ink-soft">Amostra válida até {formatShortDate("2026-12-03")}.</p>
      <Card>
        <p className="text-sm text-ink-soft">10:00 – 11:30 · Agendado</p>
        <h2 className="font-sans text-2xl font-bold tracking-tight">Lia Souza</h2>
        <p className="text-sm text-ink-soft">Micropigmentação · R$ 450,00</p>
        <FichaAgendaNote
          badge="pendente"
          patchMessage="Este procedimento recomenda um teste de contato recente. O horário segue."
          whatsAppHref={buildWaMeLink("11999990000", message)}
        />
      </Card>
    </main>
  );
}
