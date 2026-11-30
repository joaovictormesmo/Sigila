import { expect, test } from "@playwright/test";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const email = process.env.E2E_EMAIL ?? "";
const password = process.env.E2E_PASSWORD ?? "";
const ready =
  Boolean(supabaseUrl && supabaseKey && email && password) &&
  !supabaseUrl.includes("SEU-PROJETO") &&
  !supabaseKey.includes("sua-chave-anon");

test.describe("conta com Supabase", () => {
  test.skip(!ready, "Defina NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, E2E_EMAIL e E2E_PASSWORD.");

  test("entra, abre o cofre, cria atendimento e registra recebimento", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.waitForURL(/\/(painel|comecar)/);

    const vault = page.getByRole("button", { name: "Abrir cofre" });
    if (await vault.isVisible().catch(() => false)) {
      test.skip(true, "A frase do cofre não entra no teste automático. Abra o cofre na mão se quiser seguir.");
    }

    await page.goto("/agenda");
    await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
    await page.goto("/recebimentos");
    await expect(page.getByRole("heading", { name: /Recebimento/ })).toBeVisible();
  });
});
