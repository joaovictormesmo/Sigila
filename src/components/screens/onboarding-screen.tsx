"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/app-provider";
import { SigilaLock } from "@/components/brand/sigila-lock";
import { Logo } from "@/components/logo";
import { WorkHoursEditor } from "@/components/work-hours-editor";
import { ServicePresetPicker } from "@/components/service-presets";
import { Banner, Button, Field, Select, TextInput } from "@/components/ui";
import { PROFESSIONS } from "@/lib/constants";
import { createVault } from "@/lib/crypto/vault";
import { insertServicePresets, listServices } from "@/lib/data/queries";
import { passphraseStrength } from "@/lib/passphrase";
import { humanizeError } from "@/lib/errors";
import { CORE_PRESET_IDS, presetsById, presetsMissing } from "@/lib/services/presets";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { DEFAULT_WORK_HOURS, isValidInterval, slugify, type WorkHours } from "@/lib/work-hours";

export function OnboardingScreen() {
  const { profile, userId, rememberUnlock, replaceProfile } = useApp();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [businessName, setBusinessName] = useState("");
  const [profession, setProfession] = useState("manicure");
  const [phone, setPhone] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [hours, setHours] = useState<WorkHours>(DEFAULT_WORK_HOURS);
  const [passphrase, setPassphrase] = useState("");
  const [confirm, setConfirm] = useState("");
  const [ack, setAck] = useState(false);
  const [presetIds, setPresetIds] = useState<string[]>([]);
  const [presetsTouched, setPresetsTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sealed, setSealed] = useState(false);

  const link = slugTouched ? slug : slugify(businessName);

  return (
    <div>
      <Logo />
      <ol className="mt-6 grid grid-cols-2 gap-2 text-sm" aria-label="Passos">
        <li className={`rounded-xl border px-3 py-2 ${step === 1 ? "border-accent font-semibold" : "border-border text-text-secondary"}`}>
          1 · Estúdio
        </li>
        <li className={`rounded-xl border px-3 py-2 ${step === 2 ? "border-accent font-semibold" : "border-border text-text-secondary"}`}>
          2 · Cofre
        </li>
      </ol>
      <h1 className="mt-6 font-sans text-4xl font-bold tracking-tight">
        {step === 1 ? "Vamos abrir o estúdio" : "Frase-senha do cofre"}
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        {step === 1
          ? "A conta já existe. A frase que tranca as fichas é o próximo passo, e não dá para redefinir."
          : "Passo 2 de 2. Anote esta frase fora do celular. Sem ela, as fichas não abrem."}
      </p>
      {step === 1 ? (
        <form
          className="mt-6 grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const nextSlug = slugify(link);
            if (nextSlug.length < 3) {
              setError("O link precisa ter pelo menos 3 letras ou números.");
              return;
            }
            const invalidDay = Object.values(hours).some((intervals) =>
              intervals.some((interval) => !isValidInterval(interval)),
            );
            if (invalidDay) {
              setError("Confira o expediente: o fim precisa ser depois do início.");
              return;
            }
            setSlug(nextSlug);
            setError(null);
            setStep(2);
          }}
        >
          <Field label="Nome do estúdio">
            <TextInput
              required
              value={businessName}
              onChange={(event) => setBusinessName(event.target.value)}
            />
          </Field>
          <Field label="Profissão">
            <Select
              value={profession}
              onChange={(event) => {
                const next = event.target.value;
                setProfession(next);
                if (!presetsTouched) setPresetIds(next === "estetica" ? [...CORE_PRESET_IDS] : []);
              }}
            >
              {PROFESSIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Telefone do estúdio" hint="Este número pode aparecer para você. Não é a ficha da cliente.">
            <TextInput value={phone} onChange={(event) => setPhone(event.target.value)} />
          </Field>
          <Field label="Link de agendamento" hint="Suas clientes abrem este endereço. Só letras minúsculas e hífen.">
            <TextInput
              value={link}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(slugify(event.target.value));
              }}
            />
          </Field>
          <p className="text-sm text-ink-soft">sigila.app/b/{link || "seu-estudio"}</p>
          <div>
            <p className="mb-2 text-sm font-medium">Expediente</p>
            <WorkHoursEditor value={hours} onChange={setHours} />
          </div>
          <div>
            <p className="text-sm font-medium">Serviços para começar</p>
            <p className="mt-1 mb-3 text-sm leading-6 text-ink-soft">
              Opcional. Preço sugerido, dá para mudar em Serviços. Em estética, os quatro mais usados já vêm marcados.
            </p>
            <ServicePresetPicker
              existingNames={[]}
              selectedIds={presetIds}
              onToggle={(preset) => {
                setPresetsTouched(true);
                setPresetIds((current) =>
                  current.includes(preset.id) ? current.filter((id) => id !== preset.id) : [...current, preset.id],
                );
              }}
            />
          </div>
          {error ? <Banner tone="danger">{error}</Banner> : null}
          <Button type="submit">Continuar</Button>
        </form>
      ) : (
        <form
          className="mt-6 grid gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!profile || !userId) return;
            if (passphrase.length < 10) {
              setError("Use pelo menos 10 caracteres na frase-senha.");
              return;
            }
            if (passphrase !== confirm) {
              setError("As duas frases não são iguais.");
              return;
            }
            if (!ack) {
              setError("Confirme que entendeu: sem a frase, as fichas não voltam.");
              return;
            }
            setBusy(true);
            setError(null);
            try {
              const supabase = createClient();
              if (!supabase) throw new Error("Supabase não configurado.");
              const created = await createVault(passphrase);
              const nextSlug = slugify(link);
              const payload = {
                business_name: businessName.trim(),
                profession,
                phone: phone.trim() || null,
                slug: nextSlug,
                work_hours: hours,
                timezone: "America/Sao_Paulo",
                onboarding_completed: true,
                booking_enabled: true,
                kdf_salt: created.record.saltB64,
                kdf_iterations: created.record.iterations,
                public_key_spki: created.record.publicKeySpkiB64,
                encrypted_private_key: created.record.encryptedPrivateKeyB64,
                private_key_iv: created.record.privateKeyIvB64,
              };
              const { error: updateError } = await supabase.from("profiles").update(payload).eq("id", userId);
              if (updateError) throw updateError;
              const chosen = presetsById(presetIds);
              if (chosen.length > 0) {
                const existing = (await listServices(supabase, userId)) as Array<{ name: string }>;
                const missing = presetsMissing(
                  existing.map((row) => row.name),
                  chosen,
                );
                if (missing.length > 0) await insertServicePresets(supabase, userId, missing);
              }
              const next: Profile = { ...profile, ...payload, phone: payload.phone };
              replaceProfile(next);
              rememberUnlock(created.keys);
              setSealed(true);
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              window.setTimeout(() => router.push("/painel"), reduce ? 0 : 1100);
            } catch (caught) {
              setError(humanizeError(caught));
              setBusy(false);
            }
          }}
        >
          <div className="flex items-center gap-4">
            <SigilaLock open={!sealed} size={72} label={sealed ? "Cofre fechado" : "Cofre ainda aberto"} />
            <p className="text-sm leading-6 text-ink-soft">
              {sealed ? "Cofre criado neste aparelho." : "Ao confirmar, o cadeado fecha. A frase não sai daqui."}
            </p>
          </div>
          <Banner tone="warn">
            Esta frase protege as fichas só neste aparelho. Ela não é a senha de entrar e não é enviada.
            Se você esquecer, as fichas não abrem. Não há chave de recuperação nesta versão. Anote ou
            exporte uma cópia em Ajustes enquanto ainda lembra.
          </Banner>
          <Field label="Frase-senha do cofre" hint="Uma frase longa que só você sabe. Mínimo de 10 caracteres.">
            <TextInput
              type="password"
              autoComplete="new-password"
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              required
            />
          </Field>
          <PassphraseMeter value={passphrase} />
          <Field label="Repita a frase">
            <TextInput
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              required
            />
          </Field>
          <label className="flex items-start gap-2 text-sm leading-6">
            <input type="checkbox" className="mt-1" checked={ack} onChange={(event) => setAck(event.target.checked)} />
            <span>Entendi que se eu perder a frase-senha, ninguém recupera as fichas e as fotos.</span>
          </label>
          {error ? <Banner tone="danger">{error}</Banner> : null}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep(1)}>
              Voltar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Gerando o cofre…" : "Criar cofre e entrar"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function PassphraseMeter({ value }: { value: string }) {
  const strength = passphraseStrength(value);
  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full ${index < strength.score ? "bg-primary" : "bg-fill"}`}
          />
        ))}
      </div>
      <p className="mt-1 text-sm text-text-secondary">
        Força: {strength.label}. Uma frase com várias palavras é melhor do que uma senha curta.
      </p>
    </div>
  );
}
