import Link from "next/link";

const COLUMNS = [
  {
    title: "Produto",
    links: [
      { href: "#hoje", label: "Hoje" },
      { href: "#agenda", label: "Áreas" },
      { href: "#painel", label: "Em aberto" },
      { href: "/servicos", label: "Serviços" },
    ],
  },
  {
    title: "Conta",
    links: [
      { href: "/entrar", label: "Entrar" },
      { href: "/cadastro", label: "Teste de 14 dias" },
      { href: "/planos", label: "Planos" },
      { href: "/demo", label: "Prévia" },
      { href: "/painel", label: "Painel" },
      { href: "/agenda", label: "Agenda" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/termos", label: "Termos de uso" },
      { href: "/privacidade", label: "Política de privacidade" },
    ],
  },
  {
    title: "Notas",
    links: [
      { href: "#notas", label: "O que fica cifrado" },
      { href: "#caixa", label: "Caixa e casa" },
    ],
  },
];

export function LandingFooter() {
  return (
    <footer className="lp-footer">
      <p className="lp-footer-brand">SIGILA</p>
      <div className="lp-footer-grid">
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="lp-footer-copy">Fuso de Brasília · valores em real · paleta ainda provisória</p>
    </footer>
  );
}
