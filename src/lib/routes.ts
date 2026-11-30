export const PROTECTED_PREFIXES = [
  "/painel",
  "/agenda",
  "/clientes",
  "/servicos",
  "/recebimentos",
  "/financeiro",
  "/pessoal",
  "/ajustes",
  "/comecar",
];

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
