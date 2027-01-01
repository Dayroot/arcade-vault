import { expect, test } from "@playwright/test";

test("romper un bloque suma 10 y saltar de nivel pone los puntos a 0", async ({ page }) => {
  await page.goto("/games/arkanoid/play");
  const pause = page.getByRole("button", { name: "PAUSA" });
  const level = (n: number) => page.getByRole("button", { name: `Nivel ${n}`, exact: true });

  // Sin mover la paleta, la pelota rompe su primer bloque al cabo de 1,1 s y el segundo pasados 3 s.
  await pause.click();
  await expect(level(1)).toHaveAttribute("aria-current", "true");
  await page.getByRole("button", { name: "REANUDAR" }).click();
  await page.waitForTimeout(1700);
  await pause.click();
  await page.getByRole("button", { name: "FIN", exact: true }).click();
  await expect(page.locator(".modal .final")).toHaveText("10");

  await page.getByRole("button", { name: "JUGAR DE NUEVO" }).click();
  await page.waitForTimeout(1700);
  await pause.click();
  await level(3).click();
  await expect(level(3)).toBeHidden(); // la partida se reanuda
  await pause.click();
  await expect(level(3)).toHaveAttribute("aria-current", "true");
  await page.getByRole("button", { name: "FIN", exact: true }).click();
  await expect(page.locator(".modal .final")).toHaveText("0");
});

test("la pausa de un juego sin niveles no ofrece saltar", async ({ page }) => {
  await page.goto("/games/tetris/play");
  await page.getByRole("button", { name: "PAUSA" }).click();
  await expect(page.getByText("EN PAUSA")).toBeVisible();
  await expect(page.locator(".level-select")).toHaveCount(0);
});

test("SILENCIAR corta el sonido y solo aparece en juegos con sonido", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { muted: boolean[] };
    w.muted = [];
    HTMLMediaElement.prototype.play = function () {
      w.muted.push(this.muted);
      return Promise.resolve();
    };
  });
  const lastMuted = () => page.evaluate(() => (window as unknown as { muted: boolean[] }).muted.at(-1));
  await page.goto("/games/arkanoid/play");
  await page.getByRole("button", { name: "SILENCIAR" }).click();
  await expect.poll(lastMuted).toBe(true);
  await page.getByRole("button", { name: "ACTIVAR SONIDO" }).click();
  await expect.poll(lastMuted).toBe(false);
  await page.goto("/games/tetris/play");
  await expect(page.getByRole("button", { name: "PAUSA" })).toBeVisible();
  await expect(page.getByRole("button", { name: "SILENCIAR" })).toHaveCount(0);
});

test("superar un nivel muestra el aviso y retiene la pelota 2 s", async ({ page }) => {
  type Spy = { text: string; ballY: number };
  // Piloto automático: la paleta sigue a la pelota que dibuja el motor.
  await page.addInitScript(() => {
    const spy = ((window as unknown as { spy: Spy }).spy = { text: "", ballY: 0 });
    const { drawImage, fillText } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.drawImage = function (...args: unknown[]) {
      const [, sx, sy, , , x, y] = args as number[];
      if (sx === 32 && sy === 32 && y > 30) {
        spy.ballY = y;
        const rect = this.canvas.getBoundingClientRect();
        const clientX = rect.left + ((x + 8) * rect.width) / 800;
        this.canvas.dispatchEvent(new MouseEvent("mousemove", { clientX }));
      }
      return (drawImage as (...a: unknown[]) => void).apply(this, args);
    };
    CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
      if (text.includes("SUPERADO")) spy.text = text;
      return fillText.call(this, text, ...rest);
    };
  });
  const spy = () => page.evaluate(() => (window as unknown as { spy: Spy }).spy);
  await page.clock.install();
  await page.goto("/games/arkanoid/play");
  await expect(page.locator(".game-canvas")).toBeVisible();
  for (let i = 0; i < 300 && !(await spy()).text; i++) await page.clock.runFor(1000);
  expect((await spy()).text).toBe("¡NIVEL 1 SUPERADO!");
  expect((await spy()).ballY).toBe(544); // sobre la paleta
  await page.clock.runFor(2500);
  expect((await spy()).ballY).toBeLessThan(544);
});
