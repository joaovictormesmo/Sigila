import { describe, expect, it } from "vitest";
import { isAccountDeletedQuery, isDeletionConfirmed } from "@/lib/account/confirmation";
import {
  MISSING_SERVICE_ROLE_LOG,
  MISSING_SERVICE_ROLE_MESSAGE,
  deleteAccount,
  readServiceRoleKey,
  type AccountPurge,
} from "@/lib/account/deletion";

const USER = "11111111-1111-4111-8111-111111111111";

function jwt(role: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ role, ref: "projeto" })).toString("base64url");
  return `${header}.${body}.sig`;
}

function purgeSpy(): AccountPurge & { order: string[] } {
  const order: string[] = [];
  return {
    order,
    removeStorage: async () => {
      order.push("storage");
      return { error: null };
    },
    deleteAuthUser: async () => {
      order.push("auth");
      return { error: null };
    },
  };
}

describe("confirmação para apagar a conta", () => {
  it("aceita EXCLUIR com espaço, maiúscula diferente ou acento", () => {
    expect(isDeletionConfirmed("EXCLUIR")).toBe(true);
    expect(isDeletionConfirmed("excluir")).toBe(true);
    expect(isDeletionConfirmed("  Excluir  ")).toBe(true);
    expect(isDeletionConfirmed("EXCLUÍR")).toBe(true);
    expect(isDeletionConfirmed("excluir\n")).toBe(true);
    expect(isDeletionConfirmed("\u00a0excluir\u00a0")).toBe(true);
  });

  it("recusa palavra errada, vazio e pontuação", () => {
    expect(isDeletionConfirmed("")).toBe(false);
    expect(isDeletionConfirmed("   ")).toBe(false);
    expect(isDeletionConfirmed("APAGAR")).toBe(false);
    expect(isDeletionConfirmed("EXCLUIR.")).toBe(false);
    expect(isDeletionConfirmed("EXCLUIRR")).toBe(false);
  });
});

describe("service role ausente", () => {
  it("trata chave vazia, anon e publishable como ausente", () => {
    expect(readServiceRoleKey(undefined)).toBeNull();
    expect(readServiceRoleKey("")).toBeNull();
    expect(readServiceRoleKey("   ")).toBeNull();
    expect(readServiceRoleKey("curta")).toBeNull();
    expect(readServiceRoleKey(jwt("anon"))).toBeNull();
    expect(readServiceRoleKey(jwt("authenticated"))).toBeNull();
    expect(readServiceRoleKey(`sb_publishable_${"a".repeat(24)}`)).toBeNull();
    expect(readServiceRoleKey(`sua-chave-service-${"x".repeat(12)}`)).toBeNull();
    expect(readServiceRoleKey(jwt("service_role"))).toBe(jwt("service_role"));
    expect(readServiceRoleKey(`sb_secret_${"a".repeat(24)}`)).toBe(`sb_secret_${"a".repeat(24)}`);
  });

  it("avisa em português, registra o log e não apaga nada", async () => {
    const purge = purgeSpy();
    const logs: string[] = [];
    const result = await deleteAccount({
      userId: USER,
      confirmation: " excluir ",
      serviceRoleKey: null,
      purge,
      log: (message) => logs.push(message),
    });

    expect(result).toEqual({
      ok: false,
      status: 503,
      error: MISSING_SERVICE_ROLE_MESSAGE,
    });
    expect(result.ok === false && result.error).toBe(
      "Exclusão indisponível: configuração do servidor incompleta",
    );
    expect(purge.order).toEqual([]);
    expect(logs).toEqual([MISSING_SERVICE_ROLE_LOG]);
    expect(logs.join(" ")).not.toMatch(/eyJ|sb_secret_/);
  });

  it("trata a chave anon colada no lugar da service role como configuração incompleta", async () => {
    const anon = jwt("anon");
    const purge = purgeSpy();
    const logs: string[] = [];
    const result = await deleteAccount({
      userId: USER,
      confirmation: "EXCLUIR",
      serviceRoleKey: anon,
      purge,
      log: (message) => logs.push(message),
    });

    expect(result).toMatchObject({ ok: false, status: 503, error: MISSING_SERVICE_ROLE_MESSAGE });
    expect(purge.order).toEqual([]);
    expect(logs.join(" ")).not.toContain(anon);
  });
});

describe("exclusão com service role", () => {
  const key = `sb_secret_${"a".repeat(24)}`;

  it("não chama o servidor se a palavra não confere", async () => {
    const purge = purgeSpy();
    const logs: string[] = [];
    const result = await deleteAccount({
      userId: USER,
      confirmation: "APAGAR",
      serviceRoleKey: key,
      purge,
      log: (message) => logs.push(message),
    });

    expect(result).toEqual({ ok: false, status: 400, error: "Digite EXCLUIR para confirmar." });
    expect(purge.order).toEqual([]);
    expect(logs).toEqual([]);
  });

  it("apaga as fotos e depois o login", async () => {
    const purge = purgeSpy();
    const result = await deleteAccount({
      userId: USER,
      confirmation: "EXCLUÍR",
      serviceRoleKey: key,
      purge,
    });

    expect(result).toEqual({ ok: true });
    expect(purge.order).toEqual(["storage", "auth"]);
  });

  it("não apaga o login se as fotos falharem", async () => {
    let authCalls = 0;
    const result = await deleteAccount({
      userId: USER,
      confirmation: "EXCLUIR",
      serviceRoleKey: key,
      purge: {
        removeStorage: async () => ({ error: "permission denied for table objects" }),
        deleteAuthUser: async () => {
          authCalls += 1;
          return { error: null };
        },
      },
    });

    expect(result).toMatchObject({
      ok: false,
      status: 500,
      error: "Não foi possível apagar as fotos da conta. A conta não foi removida.",
    });
    expect(authCalls).toBe(0);
  });

  it("devolve erro se o login não sair", async () => {
    const result = await deleteAccount({
      userId: USER,
      confirmation: "EXCLUIR",
      serviceRoleKey: key,
      purge: {
        removeStorage: async () => ({ error: null }),
        deleteAuthUser: async () => ({ error: "Database error deleting user" }),
      },
    });

    expect(result).toEqual({
      ok: false,
      status: 500,
      error: "Não foi possível apagar o login. Tente de novo.",
    });
  });
});

describe("aviso na home", () => {
  it("só reconhece a query da conta apagada", () => {
    expect(isAccountDeletedQuery("apagada")).toBe(true);
    expect(isAccountDeletedQuery(["apagada"])).toBe(true);
    expect(isAccountDeletedQuery(" apagada ")).toBe(true);
    expect(isAccountDeletedQuery(undefined)).toBe(false);
    expect(isAccountDeletedQuery("excluida")).toBe(false);
  });
});
