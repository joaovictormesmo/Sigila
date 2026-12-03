import { describe, expect, it } from "vitest";
import { homeReturnFor } from "@/lib/home-return";

describe("atalho Início", () => {
  it("não aparece na home, no painel, no começo nem nos links de cliente", () => {
    expect(homeReturnFor("/")).toBeNull();
    expect(homeReturnFor("/painel")).toBeNull();
    expect(homeReturnFor("/painel/")).toBeNull();
    expect(homeReturnFor("/comecar")).toBeNull();
    expect(homeReturnFor("/b/estudio")).toBeNull();
    expect(homeReturnFor("/b/estudio/r")).toBeNull();
    expect(homeReturnFor("/c/estudio")).toBeNull();
    expect(homeReturnFor("/clientes/ficha-1")).toBeNull();
  });

  it("leva as abas do app de volta ao painel", () => {
    for (const path of ["/agenda", "/clientes", "/servicos", "/recebimentos", "/financeiro", "/pessoal", "/ajustes"]) {
      expect(homeReturnFor(path)).toEqual({
        href: "/painel",
        label: "Início",
        ariaLabel: "Voltar ao painel",
        mount: "shell",
      });
    }
    expect(homeReturnFor("/agenda/")).toMatchObject({ href: "/painel", mount: "shell" });
  });

  it("leva o site público de volta à home e deixa 404 e prévias internas avulsas", () => {
    for (const path of ["/entrar", "/cadastro", "/demo", "/termos", "/privacidade", "/planos"]) {
      expect(homeReturnFor(path)).toEqual({
        href: "/",
        label: "Início",
        ariaLabel: "Voltar ao início",
        mount: "site",
      });
    }
    expect(homeReturnFor("/dev/caixa")).toMatchObject({ href: "/", mount: "page" });
    expect(homeReturnFor("/alguma-pagina")).toMatchObject({ href: "/", mount: "page" });
  });
});
