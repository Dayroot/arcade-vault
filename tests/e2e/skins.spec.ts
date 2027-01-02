import { writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

// El primero es el predeterminado: el que conserva el aspecto original del juego.
const SKINS_BY_GAME = {
  asteroides: ["NEÓN", "RETRO", "CLÁSICO"],
  tetris: ["NEÓN", "RETRO", "CLÁSICO"],
  arkanoid: ["CLÁSICO", "NEÓN", "RETRO"],
  snake: ["NEÓN", "RETRO", "CLÁSICO"],
};

const skinSelect = (page: Page) => page.getByRole("combobox", { name: "Tema" });

// Espera dos frames para que el motor pinte el skin recién elegido.
const canvasImage = (page: Page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
    return document
      .querySelector<HTMLCanvasElement>(".game-canvas")!
      .toDataURL();
  });

for (const [id, skins] of Object.entries(SKINS_BY_GAME)) {
  test.describe(id, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/games/${id}/play`);
    });

    test("el selector cambia el dibujo y no la partida", async ({
      page,
    }, testInfo) => {
      await page.getByRole("button", { name: "PAUSA" }).click();
      await expect(skinSelect(page).locator("option")).toHaveText(skins);
      await expect(skinSelect(page).locator("option:checked")).toHaveText(
        skins[0],
      );
      const images: string[] = [];
      for (const name of skins) {
        await skinSelect(page).selectOption({ label: name });
        await expect(skinSelect(page).locator("option:checked")).toHaveText(
          name,
        );
        // Sin foco: las flechas vuelven a mover el juego, no el selector.
        await expect(skinSelect(page)).not.toBeFocused();
        const image = await canvasImage(page);
        images.push(image);
        await writeFile(
          testInfo.outputPath(`${id}-${name}.png`),
          Buffer.from(image.split(",")[1], "base64"),
        );
      }
      expect(new Set(images).size).toBe(skins.length);

      // La misma imagen que al principio: posiciones, puntos, vidas y nivel intactos.
      await skinSelect(page).selectOption({ label: skins[0] });
      expect((await canvasImage(page)) === images[0]).toBe(true);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("el skin sigue puesto al terminar y al jugar de nuevo", async ({
      page,
    }) => {
      // Con clics reales: al cerrarse, la lista devuelve el foco y selectOption no la abre.
      await skinSelect(page).click();
      await page.getByRole("option", { name: "RETRO" }).click();
      await expect(skinSelect(page)).not.toBeFocused();
      await page.getByRole("button", { name: "FIN", exact: true }).click();
      await page.getByRole("button", { name: "JUGAR DE NUEVO" }).click();
      await page.getByRole("button", { name: "PAUSA" }).click();
      await expect(skinSelect(page).locator("option:checked")).toHaveText(
        "RETRO",
      );
      const retro = await canvasImage(page);
      await skinSelect(page).selectOption({ label: "NEÓN" });
      expect((await canvasImage(page)) === retro).toBe(false);
    });
  });
}
