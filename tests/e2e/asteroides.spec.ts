import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/games/asteroides/play");
});

test("el canvas se ve y el HUD de React no repite puntos, vidas ni nivel", async ({ page }) => {
  await expect(page.locator(".asteroids-canvas")).toBeVisible();
  await expect(page.locator(".player-hud .hud-stat")).toHaveCount(1);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("FIN abre el modal, guardar escribe en av_scores y un espacio no reinicia", async ({ page }) => {
  await page.getByRole("button", { name: "FIN", exact: true }).click();
  await expect(page.locator(".modal")).toBeVisible();
  const input = page.getByPlaceholder("TUS INICIALES");
  await input.fill("KAI");
  await input.press("Space");
  await expect(input).toHaveValue("KAI ");
  await expect(page.locator(".modal")).toBeVisible();
  await page.getByRole("button", { name: "GUARDAR PUNTUACIÓN" }).click();
  const scores = await page.evaluate(() => JSON.parse(localStorage.getItem("av_scores")!));
  expect(scores).toEqual([{ game: "asteroides", score: 0, name: "KAI ", at: expect.any(Number) }]);
  await page.getByRole("button", { name: "JUGAR DE NUEVO" }).click();
  await expect(page.locator(".modal")).toBeHidden();
});

test("salir y volver no conserva el modal", async ({ page }) => {
  await page.getByRole("button", { name: "FIN", exact: true }).click();
  await page.getByRole("button", { name: "VOLVER AL VAULT" }).click();
  await expect(page).toHaveURL("/games");
  await page.goBack();
  await expect(page.locator(".asteroids-canvas")).toBeVisible();
  await expect(page.locator(".modal")).toBeHidden();
});
