"use client";

import { useMemo, useState } from "react";
import { ITEMS, TABS, type AreaId, type CatalogItem } from "@/components/landing/data";
import { IconCalendar, IconNote, IconSearch, IconUp, IconWallet } from "@/components/landing/icons";

const PAGE = 8;

const ICONS = {
  todos: IconNote,
  agenda: IconCalendar,
  caixa: IconWallet,
  casa: IconNote,
} as const;

export function Catalog({
  focusToken,
  inputRef,
  initialTab = "todos",
}: {
  focusToken: number;
  inputRef: React.RefObject<HTMLInputElement | null>;
  initialTab?: (typeof TABS)[number]["id"];
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"atencao" | "recentes">("atencao");
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>(initialTab);
  const [visible, setVisible] = useState(PAGE);
  const [selected, setSelected] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("pt-BR");
    return ITEMS.filter((item) => {
      if (tab !== "todos" && item.area !== tab) return false;
      if (!needle) return true;
      return `${item.title} ${item.detail} ${item.context}`.toLocaleLowerCase("pt-BR").includes(needle);
    }).sort((a, b) => (sort === "recentes" ? b.recent - a.recent : b.attention - a.attention));
  }, [query, sort, tab]);

  const shown = filtered.slice(0, visible);
  const current = ITEMS.find((item) => item.id === selected) ?? null;

  function resetPage() {
    setVisible(PAGE);
  }

  return (
    <section id="painel" className="lp-catalog" aria-label="O que está em aberto">
      <header className="lp-catalog-head">
        <div>
          <p className="lp-eyebrow">NESTA SEMANA</p>
          <h2>O que está em aberto</h2>
        </div>
        <div className="lp-tools">
          <label className="lp-search">
            <IconSearch />
            <input
              ref={inputRef}
              aria-label="Buscar no painel"
              placeholder="Buscar compromisso, conta ou meta"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                resetPage();
              }}
            />
          </label>
          <select
            aria-label="Ordenar"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as "atencao" | "recentes");
              resetPage();
            }}
          >
            <option value="atencao">Mais atenção</option>
            <option value="recentes">Mais recentes</option>
          </select>
        </div>
      </header>
      <div className="lp-tabs" role="tablist" aria-label="Filtrar">
        {TABS.map((item) => {
          const Icon = ICONS[item.id];
          const count = ITEMS.filter((row) => item.id === "todos" || row.area === item.id).length;
          return (
            <button
              key={item.id}
              type="button"
              className="lp-tab"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => {
                setTab(item.id);
                resetPage();
              }}
            >
              <Icon size={20} />
              <span>
                <b>{item.label}</b>
                <small>
                  {count} {count === 1 ? "item" : "itens"}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      {shown.length === 0 ? (
        <div className="lp-empty">
          <p>Nada com esse filtro.</p>
          {query ? (
            <button type="button" className="lp-press lp-btn lp-btn-ghost" onClick={() => setQuery("")}>
              Limpar busca
            </button>
          ) : null}
        </div>
      ) : (
        <ol className="lp-list">
          {shown.map((item, index) => (
            <li key={item.id} className="lp-item" style={{ ["--i" as string]: index }}>
              <button type="button" className="lp-row" onClick={() => setSelected(item.id)}>
                <span className="lp-rank" data-top={index < 3 ? "true" : undefined}>
                  {index + 1}
                </span>
                <span className="lp-mark">{item.title.slice(0, 1)}</span>
                <span className="lp-main">
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                  <small className="lp-by">{item.context}</small>
                </span>
                <span className="lp-who">
                  <span>{item.context}</span>
                </span>
                <span className="lp-stage-badge" data-live={item.live ? "true" : undefined}>
                  {item.stage}
                </span>
                <span className="lp-notes">{item.notes}</span>
                <span className="lp-score">
                  <IconUp />
                  {item.attention}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {filtered.length > visible ? (
        <div className="lp-more">
          <button type="button" className="lp-press lp-btn lp-btn-ghost" onClick={() => setVisible((value) => value + PAGE)}>
            Ver mais
          </button>
          <span>
            {visible} de {filtered.length}
          </span>
        </div>
      ) : null}
      {current ? <Detail item={current} onClose={() => setSelected(null)} /> : null}
      <p className="sr-only" data-focus={focusToken}>
        {focusToken ? "Busca pronta." : ""}
      </p>
    </section>
  );
}

function Detail({ item, onClose }: { item: CatalogItem; onClose: () => void }) {
  return (
    <div className="lp-detail" role="status">
      <div className="flex items-start justify-between gap-3">
        <strong>{item.title}</strong>
        <button type="button" className="text-[12px] text-text-secondary underline" onClick={onClose}>
          Fechar
        </button>
      </div>
      <p>
        {item.detail}. Isto é uma demonstração. Na conta, o mesmo tipo de linha abre a agenda, o
        recebimento ou a conta da casa.
      </p>
    </div>
  );
}

export function areaToTab(id: string): (typeof TABS)[number]["id"] | null {
  if (id === "agenda" || id === "caixa" || id === "casa") return id as AreaId;
  return null;
}
