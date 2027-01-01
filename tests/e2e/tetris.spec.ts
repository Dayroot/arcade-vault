import { expect, test } from "@playwright/test";

test("cada fila de bajada suave suma 1 punto y la página no hace scroll", async ({ page }) => {
  await page.goto("/games/tetris/play");
  await expect(page.locator(".game-canvas")).toBeVisible();
  // Esperar a REANUDAR garantiza que la página está hidratada y el motor activo.
  await page.getByRole("button", { name: "PAUSA" }).click();
  await page.getByRole("button", { name: "REANUDAR" }).click();
  const before = await page.evaluate(() => window.scrollY);
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await page.getByRole("button", { name: "FIN", exact: true }).click();
  await expect(page.locator(".modal .final")).toHaveText("3");
});

test("mantener Espacio suelta una sola pieza", async ({ page }) => {
  await page.goto("/games/tetris/play");
  await page.getByRole("button", { name: "PAUSA" }).click();
  await page.getByRole("button", { name: "REANUDAR" }).click();
  for (let i = 0; i < 4; i++) await page.keyboard.down("Space"); // repetición a partir de la segunda
  await page.keyboard.up("Space");
  await page.getByRole("button", { name: "FIN", exact: true }).click();
  // Una caída desde arriba vale como mucho 18 filas × 2; dos ya superarían ese valor.
  const score = Number(await page.locator(".modal .final").textContent());
  expect(score).toBeGreaterThan(0);
  expect(score).toBeLessThanOrEqual(36);
});
