export type HomeReturnMount = "site" | "shell" | "page";

export type HomeReturnTarget = {
  href: "/" | "/painel";
  label: "Início";
  ariaLabel: "Voltar ao início" | "Voltar ao painel";
  /** site = cabeçalho público, shell = chrome do app, page = atalho fixo avulso. */
  mount: HomeReturnMount;
};

/** Seções do app que não são a home e não trazem um Voltar próprio. */
const APP_SECTIONS = ["/agenda", "/clientes", "/servicos", "/recebimentos", "/financeiro", "/pessoal", "/ajustes"] as const;

const SITE_PATHS = ["/entrar", "/cadastro", "/demo", "/termos", "/privacidade", "/planos"] as const;

function normalize(pathname: string): string {
  const path = pathname || "/";
  if (path.length > 1 && path.endsWith("/")) return path.slice(0, -1);
  return path;
}

function isPath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Onde o atalho "Início" deve ir, ou null quando a tela já é a home,
 * já tem Voltar, ou é um link de cliente (agendamento / ficha).
 */
export function homeReturnFor(pathname: string): HomeReturnTarget | null {
  const path = normalize(pathname);
  if (path === "/") return null;
  if (isPath(path, "/b") || isPath(path, "/c")) return null;
  if (isPath(path, "/painel") || isPath(path, "/comecar")) return null;
  if (path.startsWith("/clientes/") && path !== "/clientes") return null;

  if (APP_SECTIONS.some((href) => isPath(path, href))) {
    return { href: "/painel", label: "Início", ariaLabel: "Voltar ao painel", mount: "shell" };
  }
  if (SITE_PATHS.some((href) => isPath(path, href))) {
    return { href: "/", label: "Início", ariaLabel: "Voltar ao início", mount: "site" };
  }
  return { href: "/", label: "Início", ariaLabel: "Voltar ao início", mount: "page" };
}
