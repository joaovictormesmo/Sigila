import { expect, test } from "@playwright/test";

test("a landing tem um só menu, mockup e preços que mudam", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("agenda, fichas e caixa");
  await expect(page.getByText("Ilustração")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Prévia do sigila" })).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(1);

  await page.getByRole("button", { name: "Anual" }).click();
  await expect(page.getByText(/economize 25%/).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar na lista de espera do Pro" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Privacidade" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Termos" })).toBeVisible();
});

test("o cadastro pede nome, e-mail e senha na mesma tela", async ({ page }) => {
  await page.goto("/cadastro");
  await expect(page.getByLabel("Seu nome")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toBeVisible();
  await expect(page.getByLabel("Senha")).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar conta com Google" })).toBeVisible();
});
