export type AreaId = "agenda" | "caixa" | "casa";

export type CatalogItem = {
  id: string;
  title: string;
  detail: string;
  context: string;
  area: AreaId;
  stage: string;
  live?: boolean;
  notes: number;
  attention: number;
  recent: number;
};

export const AREAS = [
  {
    id: "agenda",
    title: "Agenda",
    text: "O dia com horário, duração e o que ainda falta confirmar.",
  },
  {
    id: "fichas",
    title: "Fichas",
    text: "Anotações e arquivos que não precisam ficar legíveis no servidor.",
  },
  {
    id: "caixa",
    title: "Caixa",
    text: "O que entrou, o que está fiado e o custo de cada serviço.",
  },
  {
    id: "casa",
    title: "Casa",
    text: "Pró-labore, contas pessoais e o quanto você quer guardar.",
  },
  {
    id: "servicos",
    title: "Serviços",
    text: "Preço, duração e material de cada procedimento.",
  },
  {
    id: "link",
    title: "Link público",
    text: "A cliente escolhe um horário. O nome dela chega cifrado.",
  },
] as const;

export const ITEMS: CatalogItem[] = [
  {
    id: "consulta",
    title: "Retorno das 14h",
    detail: "Hoje · 60 min · confirmação pendente",
    context: "Agenda",
    area: "agenda",
    stage: "hoje",
    live: true,
    notes: 2,
    attention: 31,
    recent: 6,
  },
  {
    id: "aluguel",
    title: "Aluguel",
    detail: "Vence dia 5 · conta da casa",
    context: "Casa",
    area: "casa",
    stage: "a pagar",
    notes: 0,
    attention: 28,
    recent: 2,
  },
  {
    id: "fiado",
    title: "Fiado da escova",
    detail: "R$ 120,00 ainda não entrou",
    context: "Caixa",
    area: "caixa",
    stage: "a receber",
    notes: 1,
    attention: 24,
    recent: 5,
  },
  {
    id: "meta",
    title: "Reserva do mês",
    detail: "R$ 420 de R$ 800",
    context: "Casa",
    area: "casa",
    stage: "em curso",
    notes: 0,
    attention: 18,
    recent: 4,
  },
  {
    id: "ficha",
    title: "Ficha da cliente nova",
    detail: "Anamnese cifrada neste navegador",
    context: "Agenda",
    area: "agenda",
    stage: "em dia",
    notes: 4,
    attention: 16,
    recent: 7,
  },
  {
    id: "pix",
    title: "Pix da manhã",
    detail: "R$ 80,00 · material R$ 8,00",
    context: "Caixa",
    area: "caixa",
    stage: "em dia",
    notes: 0,
    attention: 9,
    recent: 3,
  },
  {
    id: "prolabore",
    title: "Pró-labore",
    detail: "Transferência para a conta pessoal",
    context: "Casa",
    area: "casa",
    stage: "em dia",
    notes: 1,
    attention: 8,
    recent: 1,
  },
  {
    id: "link",
    title: "Pedido pelo link",
    detail: "Amanhã 09:00 · nome ainda cifrado",
    context: "Agenda",
    area: "agenda",
    stage: "hoje",
    live: true,
    notes: 0,
    attention: 22,
    recent: 8,
  },
  {
    id: "mercado",
    title: "Mercado",
    detail: "Conta pessoal paga ontem",
    context: "Casa",
    area: "casa",
    stage: "em dia",
    notes: 0,
    attention: 4,
    recent: 0,
  },
  {
    id: "manicure",
    title: "Manicure simples",
    detail: "R$ 50,00 · material R$ 8,00 · 60 min",
    context: "Caixa",
    area: "caixa",
    stage: "em dia",
    notes: 0,
    attention: 6,
    recent: 1,
  },
];

export const TABS: Array<{ id: "todos" | AreaId; label: string; hint: string }> = [
  { id: "todos", label: "Tudo", hint: "visão" },
  { id: "agenda", label: "Agenda", hint: "dia" },
  { id: "caixa", label: "Caixa", hint: "serviço" },
  { id: "casa", label: "Casa", hint: "pessoal" },
];
