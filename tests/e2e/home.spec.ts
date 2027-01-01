import { expect, test } from "@playwright/test";

test("captura visual del home", async ({ page }) => {
  // Movimiento reducido: secciones .reveal visibles y sin animaciones.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  // Datos vivos: alto fijo (la altura de página no depende de ellos) y enmascarados.
  await expect(page.locator(".loading")).toHaveCount(0);
  await page.addStyleTag({ content: ".activity-card { height: 420px; overflow: hidden; }" });
  await expect(page).toHaveScreenshot("home.png", {
    fullPage: true,
    animations: "disabled",
    mask: [page.locator(".activity-card")],
  });
});

test("sin scroll horizontal", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("el stat de juegos usa el tamaño del catálogo", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".stat-n").first()).toHaveText("4");
});

const destinations: [string, string][] = [
  ["▶ EXPLORAR JUEGOS", "/games"],
  ["✦ CREAR CUENTA", "/login"],
  ["VER TODOS LOS JUEGOS →", "/games"],
  ["VER SALÓN →", "/hall-of-fame"],
  ["EMPEZAR GRATIS →", "/login"],
  ["INSERTAR MONEDA →", "/games"],
  ["ASTEROIDES", "/games/asteroides"],
];

for (const [name, path] of destinations) {
  test(`"${name}" navega a ${path}`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("main").getByRole("link", { name }).click();
    await expect(page).toHaveURL(path);
  });
}

const tabs: [string, string][] = [
  ["Inicio", "/"],
  ["Biblioteca", "/games"],
  ["Salón de la Fama", "/hall-of-fame"],
];

for (const [name, path] of tabs) {
  test(`tab "${name}" navega a ${path} y queda activo`, async ({ page, isMobile, viewport }) => {
    const mobile = isMobile || viewport!.width < 700;
    await page.goto("/login");
    if (mobile) await page.getByRole("button", { name: "Menú" }).click();
    const menu = page.locator(mobile ? ".av-mobile-panel" : ".av-nav .links");
    await menu.getByRole("link", { name }).click();
    await expect(page).toHaveURL(path);
    await expect(menu.locator("a.active")).toHaveText(name);
  });
}

test("Biblioteca sigue activa en el detalle y el reproductor", async ({ page }) => {
  for (const path of ["/games/asteroides", "/games/asteroides/play"]) {
    await page.goto(path);
    await expect(page.locator(".av-nav .links a.active")).toHaveText("Biblioteca");
  }
});
