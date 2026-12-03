"use client";

import { useEffect, useMemo, useState } from "react";
import { useOptionalApp } from "@/components/app-provider";
import { ServiceQr } from "@/components/booking/service-qr";
import { useToast } from "@/components/motion/toast";
import { ServicePresetPicker, SuggestedServices } from "@/components/service-presets";
import {
  Banner,
  Button,
  Card,
  EmptyState,
  ExampleBadge,
  Field,
  Modal,
  PageHeader,
  Select,
  TextInput,
} from "@/components/ui";
import { SERVICE_CATEGORIES } from "@/lib/booking/categories";
import { BUFFER_CHOICES, coerceBuffer } from "@/lib/booking/policy";
import { ANAMNESIS_VALIDITY_CHOICES, coerceValidadeMeses } from "@/lib/clinical";
import { reorderIds, servicePublicUrl } from "@/lib/booking/selection";
import {
  deleteService,
  listServiceAddons,
  listServiceVariants,
  listServices,
  replaceServiceOptions,
  saveService,
  updateServiceOrder,
} from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/time";
import type { ServiceAddonRow, ServiceRow, ServiceVariantRow } from "@/lib/types";
import { SERVICE_PRESETS } from "@/lib/services/presets";
import { slugify } from "@/lib/work-hours";
import { previewStudio } from "@/lib/booking/preview";

type OptionDraft = { name: string; price: string; duration: string };
type AddonDraft = { name: string; price: string; extra: string };
type Draft = {
  id: string;
  name: string;
  category: string;
  customCategory: string;
  duration: string;
  price: string;
  material: string;
  buffer: string;
  active: boolean;
  slug: string;
  exigeAnamnese: boolean;
  validadeMeses: string;
  recomendaTeste: boolean;
  retoque: string;
  variants: OptionDraft[];
  addons: AddonDraft[];
};

const emptyDraft = (): Draft => ({
  id: "",
  name: "",
  category: "Outros",
  customCategory: "",
  duration: "60",
  price: "",
  material: "",
  buffer: "0",
  active: true,
  slug: "",
  exigeAnamnese: false,
  validadeMeses: "",
  recomendaTeste: false,
  retoque: "",
  variants: [],
  addons: [],
});

function centsToField(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function normalizeService(row: ServiceRow): ServiceRow {
  return {
    ...row,
    category: row.category || "Outros",
    sort_order: row.sort_order ?? 0,
    buffer_minutes: row.buffer_minutes ?? 0,
    public_slug: row.public_slug ?? null,
    exige_anamnese: row.exige_anamnese === true,
    validade_anamnese_meses: coerceValidadeMeses(row.validade_anamnese_meses),
    recomenda_teste_contato: row.recomenda_teste_contato === true,
    dias_retoque: readRetouchDays(row.dias_retoque),
  };
}

function readRetouchDays(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 365) return null;
  return value;
}

function parseRetouchDays(value: string): number | null | "invalid" {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d+$/.test(trimmed)) return "invalid";
  const days = Number(trimmed);
  if (days < 1 || days > 365) return "invalid";
  return days;
}

export function ServicesScreen({ preview = false, initialEditId = null }: { preview?: boolean; initialEditId?: string | null }) {
  const app = useOptionalApp();
  const userId = preview ? "preview" : (app?.userId ?? null);
  const profile = preview ? { slug: "estudio-ana" } : app?.profile;
  const toast = useToast();
  const seed = preview ? previewCatalog() : { rows: [] as ServiceRow[], variants: [] as ServiceVariantRow[], addons: [] as ServiceAddonRow[] };
  const [rows, setRows] = useState<ServiceRow[]>(seed.rows);
  const [variants, setVariants] = useState<ServiceVariantRow[]>(seed.variants);
  const [addons, setAddons] = useState<ServiceAddonRow[]>(seed.addons);
  const [filter, setFilter] = useState("Todas");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!initialEditId) return;
    const row = rows.find((item) => item.id === initialEditId || item.public_slug === initialEditId);
    if (!row) return;
    setDraft(draftFrom(row, variants.filter((item) => item.service_id === row.id), addons.filter((item) => item.service_id === row.id)));
    // Abre o editor uma vez na prévia. Não reabre se a pessoa fechar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEditId]);

  async function reload() {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    const [services, nextVariants, nextAddons] = await Promise.all([
      listServices(supabase, userId),
      listServiceVariants(supabase, userId),
      listServiceAddons(supabase, userId),
    ]);
    setRows((services as ServiceRow[]).map(normalizeService));
    setVariants(nextVariants as ServiceVariantRow[]);
    setAddons(nextAddons as ServiceAddonRow[]);
  }

  useEffect(() => {
    if (preview) return;
    void reload().catch((caught) => setError(humanizeError(caught)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, preview]);

  const categories = useMemo(() => {
    const present = new Set(rows.map((row) => row.category || "Outros"));
    const known = SERVICE_CATEGORIES.filter((category) => present.has(category));
    const extra = [...present].filter((category) => !SERVICE_CATEGORIES.includes(category as (typeof SERVICE_CATEGORIES)[number]));
    extra.sort((a, b) => a.localeCompare(b, "pt-BR"));
    return ["Todas", ...known, ...extra];
  }, [rows]);

  const visible = rows.filter((row) => filter === "Todas" || row.category === filter);
  const groups = groupRows(visible);

  return (
    <div>
      <PageHeader
        title="Serviços"
        lede="Categoria, preço, duração e, se quiser, opções e extras no mesmo serviço. O respiro bloqueia a sua agenda e a cliente não vê esse tempo."
        action={
          <Button type="button" onClick={() => setDraft(emptyDraft())}>
            Novo serviço
          </Button>
        }
      />
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <Card className="mb-4">
        {preview ? (
          <div className="grid gap-3">
            <div>
              <h2 className="font-sans text-2xl font-bold leading-snug tracking-tight">Serviços sugeridos</h2>
              <p className="mt-1 text-sm leading-6 text-ink-soft">
                Um toque adiciona, já com categoria, respiro e opções. O que você já cadastrou com o mesmo nome não
                muda e não duplica.
              </p>
            </div>
            <ServicePresetPicker
              existingNames={rows.map((row) => row.name)}
              onToggle={() => toast("Na prévia as sugestões já estão na lista.")}
            />
          </div>
        ) : (
          <SuggestedServices onChanged={() => void reload().catch((caught) => setError(humanizeError(caught)))} />
        )}
      </Card>
      {rows.length > 0 ? (
        <div className="mb-4 flex snap-x gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtrar categoria">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={filter === category}
              onClick={() => setFilter(category)}
              className={`inline-flex min-h-11 shrink-0 snap-start items-center rounded-full border px-4 text-sm font-semibold ${
                filter === category ? "border-transparent bg-primary text-on-primary" : "border-line bg-card"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyState title="Nenhum serviço ainda" action={null}>
          Cadastre o que você faz ou toque numa sugestão. O link público só mostra os ativos.
        </EmptyState>
      ) : (
        <div className="grid gap-8">
          {groups.map((group) => (
            <section key={group.category}>
              <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-clay-deep">{group.category}</h2>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                {group.items.map((row) => {
                  const options = variants.filter((item) => item.service_id === row.id);
                  const extras = addons.filter((item) => item.service_id === row.id);
                  const link =
                    origin && profile?.slug && row.public_slug
                      ? servicePublicUrl(origin, profile.slug, row.public_slug)
                      : "";
                  return (
                    <Card key={row.id}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-medium">{row.name}</h3>
                            {row.is_example ? <ExampleBadge /> : null}
                            {!row.active ? <span className="text-xs text-ink-soft">Arquivado</span> : null}
                          </div>
                          <p className="mt-1 text-sm text-ink-soft">
                            {formatDuration(row.duration_minutes)} · {formatBRL(row.price_cents)} · material{" "}
                            {formatBRL(row.material_cost_cents)}
                          </p>
                          {row.buffer_minutes > 0 ? (
                            <p className="mt-1 text-xs text-text-faint">
                              Respiro de {row.buffer_minutes} min na sua agenda. A cliente não vê.
                            </p>
                          ) : null}
                          {options.length > 0 ? (
                            <p className="mt-2 text-sm text-ink-soft">
                              Opções: {options.map((item) => item.name).join(" · ")}
                            </p>
                          ) : null}
                          {extras.length > 0 ? (
                            <p className="mt-1 text-sm text-ink-soft">
                              Extras: {extras.map((item) => `${item.name} +${item.extra_minutes} min`).join(" · ")}
                            </p>
                          ) : null}
                          {row.exige_anamnese || row.recomenda_teste_contato ? (
                            <p className="mt-1 text-xs text-ink-soft">
                              {[
                                row.exige_anamnese
                                  ? row.validade_anamnese_meses
                                    ? `Pede ficha · ${row.validade_anamnese_meses} meses`
                                    : "Pede ficha a cada visita"
                                  : null,
                                row.recomenda_teste_contato ? "Teste de contato" : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          ) : null}
                          {row.dias_retoque ? (
                            <p className="mt-1 text-xs text-ink-soft">Retoque em {row.dias_retoque} dias</p>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button type="button" variant="secondary" onClick={() => setDraft(draftFrom(row, options, extras))}>
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={!link}
                          onClick={() => {
                            if (!link) return;
                            void navigator.clipboard.writeText(link).then(
                              () => toast("Link do serviço copiado."),
                              () => setError("Não foi possível copiar o link."),
                            );
                          }}
                        >
                          Copiar link do serviço
                        </Button>
                        <Button type="button" variant="ghost" disabled={!link} onClick={() => link && setQrUrl(link)}>
                          QR
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => void move(group.items, row.id, -1)}>
                          Subir
                        </Button>
                        <Button type="button" variant="ghost" onClick={() => void move(group.items, row.id, 1)}>
                          Descer
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={async () => {
                            if (!confirm("Apagar este serviço? Atendimentos antigos continuam, sem o nome.")) return;
                            if (preview) {
                              setRows((current) => current.filter((item) => item.id !== row.id));
                              setVariants((current) => current.filter((item) => item.service_id !== row.id));
                              setAddons((current) => current.filter((item) => item.service_id !== row.id));
                              return;
                            }
                            const supabase = createClient();
                            if (!supabase) return;
                            try {
                              await deleteService(supabase, row.id);
                              await reload();
                            } catch (caught) {
                              setError(humanizeError(caught));
                            }
                          }}
                        >
                          Apagar
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
      <ServiceEditor
        draft={draft}
        busy={busy}
        onClose={() => setDraft(null)}
        onChange={setDraft}
        onSubmit={() => void save()}
      />
      <Modal open={Boolean(qrUrl)} title="Link do serviço" onClose={() => setQrUrl(null)}>
        {qrUrl ? (
          <div>
            <ServiceQr url={qrUrl} />
            <p className="mt-4 text-sm leading-6 break-all text-ink-soft">{qrUrl}</p>
            <Button
              type="button"
              className="mt-4"
              onClick={() =>
                void navigator.clipboard.writeText(qrUrl).then(() => toast("Link do serviço copiado."))
              }
            >
              Copiar link do serviço
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );

  async function move(items: ServiceRow[], id: string, direction: -1 | 1) {
    const next = reorderIds(
      items.map((item) => item.id),
      id,
      direction,
    );
    if (!next) return;
    if (preview) {
      setRows((current) =>
        current.map((row) => {
          const update = next.find((item) => item.id === row.id);
          return update ? { ...row, sort_order: update.sortOrder } : row;
        }),
      );
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    try {
      await updateServiceOrder(supabase, next);
      await reload();
    } catch (caught) {
      setError(humanizeError(caught));
    }
  }

  async function save() {
    if (!draft || !userId) return;
    const price = parseBRLToCents(draft.price);
    const material = parseBRLToCents(draft.material || "0");
    const duration = Number(draft.duration);
    const category = (draft.category === "outra" ? draft.customCategory : draft.category).trim();
    if (price === null || material === null || !Number.isFinite(duration)) {
      setError("Preço, material e duração precisam ser números.");
      return;
    }
    if (!category || category.length > 40) {
      setError("Escolha uma categoria de até 40 letras.");
      return;
    }
    const buffer = coerceBuffer(Number(draft.buffer));
    if (buffer !== Number(draft.buffer)) {
      setError("Escolha um tempo de respiro da lista.");
      return;
    }
    const parsedVariants: Array<{ name: string; priceCents: number; durationMinutes: number }> = [];
    for (const variant of draft.variants) {
      const variantPrice = parseBRLToCents(variant.price);
      const variantDuration = Number(variant.duration);
      if (!variant.name.trim() || variantPrice === null || !Number.isFinite(variantDuration)) {
        setError("Cada opção precisa de nome, preço e duração.");
        return;
      }
      parsedVariants.push({
        name: variant.name.trim(),
        priceCents: variantPrice,
        durationMinutes: variantDuration,
      });
    }
    const parsedAddons: Array<{ name: string; priceCents: number; extraMinutes: number }> = [];
    for (const addon of draft.addons) {
      const addonPrice = parseBRLToCents(addon.price);
      const extra = Number(addon.extra);
      if (!addon.name.trim() || addonPrice === null || !Number.isFinite(extra)) {
        setError("Cada extra precisa de nome, preço e minutos.");
        return;
      }
      parsedAddons.push({ name: addon.name.trim(), priceCents: addonPrice, extraMinutes: extra });
    }
    const retoque = parseRetouchDays(draft.retoque);
    if (retoque === "invalid") {
      setError("O lembrete de retoque fica em branco ou entre 1 e 365 dias.");
      return;
    }
    const slug = slugify(draft.slug || draft.name);
    setBusy(true);
    setError(null);
    try {
      if (preview) {
        const id = draft.id || `preview-${draft.name}`;
        setRows((current) => {
          const nextRow: ServiceRow = {
            id,
            name: draft.name.trim(),
            duration_minutes: duration,
            price_cents: price,
            material_cost_cents: material,
            active: draft.active,
            is_example: false,
            category,
            sort_order: draft.id ? (current.find((row) => row.id === draft.id)?.sort_order ?? 0) : nextSort(current),
            buffer_minutes: buffer,
            public_slug: slug || null,
            exige_anamnese: draft.exigeAnamnese,
            validade_anamnese_meses: draft.exigeAnamnese ? coerceValidadeMeses(draft.validadeMeses) : null,
            recomenda_teste_contato: draft.recomendaTeste,
            dias_retoque: retoque,
          };
          return draft.id ? current.map((row) => (row.id === draft.id ? nextRow : row)) : [...current, nextRow];
        });
        setVariants((current) => [
          ...current.filter((item) => item.service_id !== id),
          ...parsedVariants.map((variant, index) => ({
            id: `${id}-v-${index}`,
            service_id: id,
            name: variant.name,
            price_cents: variant.priceCents,
            duration_minutes: variant.durationMinutes,
            sort_order: index,
            active: true,
          })),
        ]);
        setAddons((current) => [
          ...current.filter((item) => item.service_id !== id),
          ...parsedAddons.map((addon, index) => ({
            id: `${id}-a-${index}`,
            service_id: id,
            name: addon.name,
            price_cents: addon.priceCents,
            extra_minutes: addon.extraMinutes,
            sort_order: index,
            active: true,
          })),
        ]);
        setDraft(null);
        toast("Prévia salva nesta tela. Nada foi para o banco.");
        return;
      }
      const supabase = createClient();
      if (!supabase) return;
      const saved = await saveService(supabase, {
        id: draft.id || undefined,
        professionalId: userId,
        name: draft.name.trim(),
        durationMinutes: duration,
        priceCents: price,
        materialCostCents: material,
        active: draft.active,
        category,
        bufferMinutes: buffer,
        publicSlug: slug || null,
        sortOrder: draft.id ? rows.find((row) => row.id === draft.id)?.sort_order ?? 0 : nextSort(rows),
        exigeAnamnese: draft.exigeAnamnese,
        validadeAnamneseMeses: draft.exigeAnamnese ? coerceValidadeMeses(draft.validadeMeses) : null,
        recomendaTesteContato: draft.recomendaTeste,
        diasRetoque: retoque,
      });
      await replaceServiceOptions(supabase, {
        professionalId: userId,
        serviceId: saved.id as string,
        variants: parsedVariants,
        addons: parsedAddons,
      });
      setDraft(null);
      await reload();
      toast("Serviço salvo.");
    } catch (caught) {
      setError(humanizeError(caught));
    } finally {
      setBusy(false);
    }
  }
}

function groupRows(rows: ServiceRow[]): Array<{ category: string; items: ServiceRow[] }> {
  const order = [...SERVICE_CATEGORIES];
  const ranked = [...rows].sort((a, b) => {
    const ai = order.indexOf(a.category as (typeof SERVICE_CATEGORIES)[number]);
    const bi = order.indexOf(b.category as (typeof SERVICE_CATEGORIES)[number]);
    const ar = ai === -1 ? order.length : ai;
    const br = bi === -1 ? order.length : bi;
    if (ar !== br) return ar - br;
    if (ar === order.length && a.category !== b.category) return a.category.localeCompare(b.category, "pt-BR");
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.name.localeCompare(b.name, "pt-BR");
  });
  const groups: Array<{ category: string; items: ServiceRow[] }> = [];
  for (const row of ranked) {
    const last = groups[groups.length - 1];
    if (!last || last.category !== row.category) groups.push({ category: row.category, items: [row] });
    else last.items.push(row);
  }
  return groups;
}

function nextSort(rows: ServiceRow[]): number {
  return rows.reduce((max, row) => Math.max(max, row.sort_order), 0) + 10;
}

function previewCatalog(): { rows: ServiceRow[]; variants: ServiceVariantRow[]; addons: ServiceAddonRow[] } {
  const studio = previewStudio();
  return {
    rows: studio.services.map((service) => ({
      id: service.id,
      name: service.name,
      duration_minutes: service.durationMinutes,
      price_cents: service.priceCents,
      material_cost_cents: 0,
      active: true,
      is_example: false,
      category: service.category,
      sort_order: service.sortOrder,
      buffer_minutes: service.bufferMinutes,
      public_slug: service.publicSlug,
      exige_anamnese: service.exigeAnamnese,
      validade_anamnese_meses: service.validadeAnamneseMeses,
      recomenda_teste_contato: service.recomendaTesteContato,
      dias_retoque: SERVICE_PRESETS.find((preset) => preset.id === service.id)?.retouchDays ?? null,
    })),
    variants: studio.services.flatMap((service) =>
      service.variants.map((variant) => ({
        id: variant.id,
        service_id: service.id,
        name: variant.name,
        price_cents: variant.priceCents,
        duration_minutes: variant.durationMinutes,
        sort_order: variant.sortOrder,
        active: true,
      })),
    ),
    addons: studio.services.flatMap((service) =>
      service.addons.map((addon) => ({
        id: addon.id,
        service_id: service.id,
        name: addon.name,
        price_cents: addon.priceCents,
        extra_minutes: addon.extraMinutes,
        sort_order: addon.sortOrder,
        active: true,
      })),
    ),
  };
}

function draftFrom(row: ServiceRow, variants: ServiceVariantRow[], addons: ServiceAddonRow[]): Draft {
  const known = SERVICE_CATEGORIES.includes(row.category as (typeof SERVICE_CATEGORIES)[number]);
  return {
    id: row.id,
    name: row.name,
    category: known ? row.category : "outra",
    customCategory: known ? "" : row.category,
    duration: String(row.duration_minutes),
    price: centsToField(row.price_cents),
    material: centsToField(row.material_cost_cents),
    buffer: String(row.buffer_minutes ?? 0),
    active: row.active,
    slug: row.public_slug ?? "",
    exigeAnamnese: row.exige_anamnese === true,
    validadeMeses: row.validade_anamnese_meses ? String(row.validade_anamnese_meses) : "",
    recomendaTeste: row.recomenda_teste_contato === true,
    retoque: row.dias_retoque ? String(row.dias_retoque) : "",
    variants: variants.map((item) => ({
      name: item.name,
      price: centsToField(item.price_cents),
      duration: String(item.duration_minutes),
    })),
    addons: addons.map((item) => ({
      name: item.name,
      price: centsToField(item.price_cents),
      extra: String(item.extra_minutes),
    })),
  };
}

function ServiceEditor({
  draft,
  busy,
  onClose,
  onChange,
  onSubmit,
}: {
  draft: Draft | null;
  busy: boolean;
  onClose: () => void;
  onChange: (draft: Draft) => void;
  onSubmit: () => void;
}) {
  return (
    <Modal open={Boolean(draft)} title={draft?.id ? "Editar serviço" : "Novo serviço"} onClose={onClose}>
      {draft ? (
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <Field label="Nome">
            <TextInput required value={draft.name} onChange={(event) => onChange({ ...draft, name: event.target.value })} />
          </Field>
          <Field label="Categoria">
            <Select value={draft.category} onChange={(event) => onChange({ ...draft, category: event.target.value })}>
              {SERVICE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
              <option value="outra">Outra</option>
            </Select>
          </Field>
          {draft.category === "outra" ? (
            <Field label="Nome da categoria">
              <TextInput
                required
                value={draft.customCategory}
                onChange={(event) => onChange({ ...draft, customCategory: event.target.value })}
              />
            </Field>
          ) : null}
          <div className="grid grid-cols-2 items-start gap-3">
            <Field label="Duração (min)">
              <TextInput
                required
                inputMode="numeric"
                value={draft.duration}
                onChange={(event) => onChange({ ...draft, duration: event.target.value })}
              />
            </Field>
            <Field label="Respiro na agenda" hint="A cliente não vê esses minutos.">
              <Select value={draft.buffer} onChange={(event) => onChange({ ...draft, buffer: event.target.value })}>
                {BUFFER_CHOICES.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes === 0 ? "Sem respiro" : `${minutes} min`}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Preço">
              <TextInput
                required
                inputMode="decimal"
                placeholder="80,00"
                value={draft.price}
                onChange={(event) => onChange({ ...draft, price: event.target.value })}
              />
            </Field>
            <Field label="Custo de material">
              <TextInput
                inputMode="decimal"
                placeholder="8,00"
                value={draft.material}
                onChange={(event) => onChange({ ...draft, material: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Lembrete de retoque (dias)" hint="Em branco, sem lembrete. Micropigmentação costuma ser 30. Design e lash, 21.">
            <TextInput
              inputMode="numeric"
              placeholder="30"
              value={draft.retoque}
              onChange={(event) => onChange({ ...draft, retoque: event.target.value })}
            />
          </Field>
          <div className="grid gap-2">
            <Switch
              pressed={draft.exigeAnamnese}
              label="Pede ficha"
              hint="Depois da reserva, a cliente vê o caminho para preencher. O horário não trava."
              onClick={() => onChange({ ...draft, exigeAnamnese: !draft.exigeAnamnese })}
            />
            {draft.exigeAnamnese ? (
              <Field label="Validade da ficha">
                <Select value={draft.validadeMeses} onChange={(event) => onChange({ ...draft, validadeMeses: event.target.value })}>
                  {ANAMNESIS_VALIDITY_CHOICES.map((choice) => (
                    <option key={choice.label} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
            <Switch
              pressed={draft.recomendaTeste}
              label="Recomenda teste de contato"
              hint="Aviso no passo 3. O resultado fica só no cofre da cliente."
              onClick={() => onChange({ ...draft, recomendaTeste: !draft.recomendaTeste })}
            />
          </div>
          <Field label="Link do serviço" hint="Vai no fim do endereço, para mandar no Instagram ou no WhatsApp.">
            <TextInput
              value={draft.slug}
              placeholder={slugify(draft.name)}
              onChange={(event) => onChange({ ...draft, slug: slugify(event.target.value) })}
            />
          </Field>
          <OptionList
            title="Opções"
            hint="Ex.: Simples ou Com henna. Cada uma tem preço e duração."
            empty="Sem opções. O preço de cima vale para o serviço."
            addLabel="Adicionar opção"
            rows={draft.variants}
            onAdd={() => onChange({ ...draft, variants: [...draft.variants, { name: "", price: "", duration: draft.duration }] })}
            onChange={(variants) => onChange({ ...draft, variants })}
            thirdLabel="Min"
            thirdKey="duration"
          />
          <OptionList
            title="Extras"
            hint="A cliente soma na reserva. Ex.: Henna +15 min."
            empty="Sem extras."
            addLabel="Adicionar extra"
            rows={draft.addons}
            onAdd={() => onChange({ ...draft, addons: [...draft.addons, { name: "", price: "", extra: "15" }] })}
            onChange={(addons) => onChange({ ...draft, addons })}
            thirdLabel="Min a mais"
            thirdKey="extra"
          />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => onChange({ ...draft, active: event.target.checked })}
            />
            Ativo no link público
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Fechar
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Salvando…" : "Salvar"}
            </Button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}

function Switch({
  pressed,
  label,
  hint,
  onClick,
}: {
  pressed: boolean;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={pressed}
      onClick={onClick}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-3 py-2 text-left"
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs leading-5 text-ink-soft">{hint}</span>
      </span>
      <span
        className={`relative h-8 w-14 shrink-0 rounded-full shadow-[inset_2px_2px_4px_rgba(42,34,28,0.16),inset_-1px_-1px_2px_rgba(255,255,255,0.7)] ${
          pressed ? "bg-primary" : "bg-well"
        }`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-1 h-6 w-6 rounded-full bg-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_4px_rgba(42,34,28,0.18)] ${
            pressed ? "left-7" : "left-1"
          }`}
        />
      </span>
    </button>
  );
}

function OptionList<T extends { name: string; price: string }>({
  title,
  hint,
  empty,
  addLabel,
  rows,
  onAdd,
  onChange,
  thirdLabel,
  thirdKey,
}: {
  title: string;
  hint: string;
  empty: string;
  addLabel: string;
  rows: T[];
  onAdd: () => void;
  onChange: (rows: T[]) => void;
  thirdLabel: string;
  thirdKey: "duration" | "extra";
}) {
  return (
    <div className="rounded-2xl border border-line p-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-medium">{title}</h3>
        <Button type="button" variant="secondary" onClick={onAdd}>
          {addLabel}
        </Button>
      </div>
      <p className="mt-1 text-xs leading-5 text-ink-soft">{hint}</p>
      {rows.length === 0 ? <p className="mt-3 text-sm text-ink-soft">{empty}</p> : null}
      <div className="mt-3 grid gap-3">
        {rows.map((row, index) => (
          <div key={index} className="grid grid-cols-[1fr_5.5rem_4.5rem_auto] items-end gap-2">
            <Field label={index === 0 ? "Nome" : ""}>
              <TextInput
                value={row.name}
                aria-label={`${title} ${index + 1}`}
                onChange={(event) => onChange(rows.map((item, itemIndex) => (itemIndex === index ? { ...item, name: event.target.value } : item)))}
              />
            </Field>
            <Field label={index === 0 ? "Preço" : ""}>
              <TextInput
                inputMode="decimal"
                value={row.price}
                aria-label={`Preço ${index + 1}`}
                onChange={(event) => onChange(rows.map((item, itemIndex) => (itemIndex === index ? { ...item, price: event.target.value } : item)))}
              />
            </Field>
            <Field label={index === 0 ? thirdLabel : ""}>
              <TextInput
                inputMode="numeric"
                value={String(row[thirdKey as keyof T] ?? "")}
                aria-label={`${thirdLabel} ${index + 1}`}
                onChange={(event) =>
                  onChange(
                    rows.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, [thirdKey]: event.target.value } : item,
                    ),
                  )
                }
              />
            </Field>
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm text-accent"
              onClick={() => onChange(rows.filter((_, itemIndex) => itemIndex !== index))}
            >
              Tirar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
