import { expect, test, type Page } from "@playwright/test";

// El insert se intercepta: las pruebas no escriben en la base.
async function interceptInsert(page: Page, reply: () => number = () => 201) {
  const sent: unknown[] = [];
  await page.route("**/rest/v1/scores*", async (route) => {
    if (route.request().method() === "POST") sent.push(route.request().postDataJSON());
    await route.fulfill({ status: reply(), headers: { "access-control-allow-origin": "*" }, body: "" });
  });
  return sent;
}

const finish = (page: Page) => page.getByRole("button", { name: "FIN", exact: true }).click();
// Arkanoid puntúa solo al cabo de 1 s: se compara con el modal, no con 0.
const finalScore = async (page: Page) => Number(await page.locator(".modal .final").textContent());
const saveButton = (page: Page) => page.getByRole("button", { name: "GUARDAR PUNTUACIÓN" });

for (const id of ["asteroides", "tetris", "arkanoid", "snake"]) {
  test.describe(id, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/games/${id}/play`);
    });

    test("el canvas se ve y el HUD de React no repite puntos, vidas ni nivel", async ({ page }) => {
      await expect(page.locator(".game-canvas")).toBeVisible();
      await expect(page.locator(".player-hud .hud-stat")).toHaveCount(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("sin sesión pide nombre, lo normaliza, guarda y un espacio no reinicia", async ({ page }) => {
      const sent = await interceptInsert(page);
      await finish(page);
      await expect(saveButton(page)).toBeDisabled();
      const input = page.getByPlaceholder("TUS INICIALES");
      await input.fill("kai");
      await input.press("Space");
      await expect(input).toHaveValue("KAI ");
      await expect(page.locator(".modal")).toBeVisible();
      await saveButton(page).click();
      await expect(page.locator(".toast-saved")).toBeVisible();
      expect(sent).toEqual([{ game_id: id, player: "KAI", score: await finalScore(page) }]);
      await page.getByRole("button", { name: "JUGAR DE NUEVO" }).click();
      await expect(page.locator(".modal")).toBeHidden();
    });

    test("con sesión no pide nombre y guarda el del usuario", async ({ page }) => {
      const sent = await interceptInsert(page);
      await page.evaluate(() => localStorage.setItem("av_user", JSON.stringify({ name: "NEO" })));
      await page.reload();
      await finish(page);
      await expect(page.getByPlaceholder("TUS INICIALES")).toHaveCount(0);
      await saveButton(page).click();
      await expect(page.locator(".toast-saved")).toBeVisible();
      expect(sent).toEqual([{ game_id: id, player: "NEO", score: await finalScore(page) }]);
    });

    test("sin conexión muestra el error y permite reintentar", async ({ page }) => {
      await page.route("**/rest/v1/scores*", (route) => route.abort("internetdisconnected"));
      await finish(page);
      await page.getByPlaceholder("TUS INICIALES").fill("KAI");
      await saveButton(page).click();
      await expect(page.locator(".save-error")).toBeVisible();
      await page.unroute("**/rest/v1/scores*");
      await interceptInsert(page);
      await saveButton(page).click();
      await expect(page.locator(".toast-saved")).toBeVisible();
    });

    test("salir y volver no conserva el modal", async ({ page }) => {
      await page.getByRole("button", { name: "FIN", exact: true }).click();
      await page.getByRole("button", { name: "VOLVER AL VAULT" }).click();
      await expect(page).toHaveURL("/games");
      await page.goBack();
      await expect(page.locator(".game-canvas")).toBeVisible();
      await expect(page.locator(".modal")).toBeHidden();
    });
  });
}
