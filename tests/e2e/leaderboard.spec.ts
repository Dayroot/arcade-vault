import { expect, test, type Page } from "@playwright/test";

// Solo lectura. "caida" no es jugable (RLS): nunca tiene puntuaciones.
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test("/games enlaza al catálogo en lista, con los 9 juegos y sus columnas", async ({ page }) => {
  await page.goto("/games");
  await page.getByRole("link", { name: "Ver el catálogo en lista" }).click();
  await expect(page).toHaveURL("/games/list");
  await expect(page.locator(".catalog tbody tr")).toHaveCount(9);
  await expect(page.locator(".catalog th")).toHaveText([
    "Juego", "Categoría", "Descripción", "Mejor score", "Partidas", "Jugable", "Ficha",
  ]);
  await expect(page.locator(".catalog .c-yes")).toHaveCount(1);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("link", { name: "Ver ficha de CAÍDA" }).click();
  await expect(page).toHaveURL("/games/caida");
});

test("el salón abre en GLOBAL y un juego sin marcas invita a jugar", async ({ page }) => {
  await page.goto("/hall-of-fame");
  await expect(page.locator(".hall-tabs .chip").first()).toHaveText("GLOBAL");
  await expect(page.locator(".hall-tabs .chip.active")).toHaveText("GLOBAL");
  await expect(page.locator(".hall-tabs .chip")).toHaveCount(10);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "CAÍDA", exact: true }).click();
  await expect(page.locator(".empty-scores")).toContainText("SÉ EL PRIMERO");
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("la ficha sin puntuaciones muestra —, 0 y SÉ EL PRIMERO", async ({ page }) => {
  await page.goto("/games/caida");
  await expect(page.locator(".stat-strip .v").nth(0)).toHaveText("0");
  await expect(page.locator(".stat-strip .v").nth(1)).toHaveText("—");
  await expect(page.locator(".leaderboard")).toContainText("SÉ EL PRIMERO");
});
