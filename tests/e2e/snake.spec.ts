import { expect, test, type Page } from "@playwright/test";

const score = (page: Page) => page.locator(".modal .final");

test.beforeEach(async ({ page }) => {
  await page.goto("/games/snake/play");
  // Esperar a REANUDAR garantiza que la página está hidratada y el motor activo.
  await page.getByRole("button", { name: "PAUSA" }).click();
  await page.getByRole("button", { name: "REANUDAR" }).click();
  // Las frutas siguientes salen en la primera casilla libre, lejos de la serpiente.
  await page.evaluate(() => (Math.random = () => 0));
});

test("come la primera fruta, suma 10 y el muro termina la partida", async ({ page }) => {
  await page.keyboard.press("ArrowRight");
  await expect(score(page)).toHaveText("10", { timeout: 10_000 }); // el modal se abre sin pulsar FIN
  await page.getByRole("button", { name: "JUGAR DE NUEVO" }).click();
  await expect(page.locator(".modal")).toBeHidden();
  await page.getByRole("button", { name: "FIN", exact: true }).click();
  await expect(score(page)).toHaveText("0");
});

test("espera la primera tecla y no gira 180°", async ({ page }) => {
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(4500); // de haber arrancado, ya habría chocado
  await expect(page.locator(".modal")).toBeHidden();
  const before = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("KeyS");
  await page.keyboard.press("ArrowUp"); // contraria a la pendiente: se ignora
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await expect(score(page)).toHaveText("0"); // choca con el muro inferior, sin pasar por la fruta
});
