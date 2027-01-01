import { expect, test, type Page } from "@playwright/test";

// Solo lectura, contra datos vivos: no se asume cuántas puntuaciones hay.
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("/games enlaza al catálogo en lista, con sus columnas", async ({ page }) => {
  await page.goto("/games");
  await page.getByRole("link", { name: "Ver el catálogo en lista" }).click();
  await expect(page).toHaveURL("/games/list");
  await expect(page.locator(".catalog tbody tr")).toHaveCount(4);
  await expect(page.locator(".catalog th")).toHaveText([
    "Juego", "Categoría", "Descripción", "Mejor score", "Partidas", "Jugable", "Ficha",
  ]);
  await expect(page.locator(".catalog .c-yes")).toHaveCount(4);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: "Ver ficha de ASTEROIDES" }).click();
  await expect(page).toHaveURL("/games/asteroides");
});

test("el salón abre en GLOBAL y tiene una pestaña por juego", async ({ page }) => {
  await page.goto("/hall-of-fame");
  await expect(page.locator(".hall-tabs .chip")).toHaveText(["GLOBAL", "ASTEROIDES", "TETRIS", "ARKANOID", "SNAKE"]);
  await expect(page.locator(".hall-tabs .chip.active")).toHaveText("GLOBAL");
  await expect(page.locator(".hall-table, .empty-scores")).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "ASTEROIDES", exact: true }).click();
  await expect(page.locator(".hall-table, .empty-scores")).toBeVisible();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("la ficha muestra las marcas o invita a ser el primero", async ({ page }) => {
  await page.goto("/games/asteroides");
  await expect(page.locator(".leaderboard")).toBeVisible();
  if (await page.locator(".lb-row").count()) return;
  await expect(page.locator(".stat-strip .v").nth(0)).toHaveText("0");
  await expect(page.locator(".stat-strip .v").nth(1)).toHaveText("—");
  await expect(page.locator(".leaderboard")).toContainText("SÉ EL PRIMERO");
});
