import { expect, test } from "@playwright/test";

test("a demo usa a mesma fonte e atualiza o caixa", async ({ page }) => {
  await page.goto("/demo");
  await page.getByText("Faturamento do mês").scrollIntoViewIfNeeded();
  const faturamento = page.getByText("R$ 4.280,00");
  await expect(faturamento.first()).toBeVisible();
  await expect(page.getByText("R$ 0,00")).toHaveCount(0);
  await expect(page.getByText("EXEMPLO", { exact: false }).first()).toBeVisible();

  await page.getByRole("button", { name: "Marcar horário" }).click();
  await expect(page.getByText("EXEMPLO — Manicure")).toBeVisible();

  await page.getByRole("button", { name: "Registrar recebimento" }).click();
  await expect(page.getByText("R$ 4.360,00").first()).toBeVisible();
  await expect(page.getByText("R$ 3.690,00").first()).toBeVisible();

  await page.getByRole("button", { name: "Registrar fiado" }).click();
  await expect(page.getByText("EXEMPLO — Pacote em aberto")).toBeVisible();
  await expect(page.getByRole("link", { name: "Crie sua conta" })).toBeVisible();
});
