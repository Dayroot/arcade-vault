import { expect, test, type Page } from "@playwright/test";

// El servidor de pruebas arranca sin RESEND_API_KEY (playwright.config.ts): nada se envía.

async function fill(page: Page, name = "px_kai", email = "kai@vault.gg", msg = "Hola") {
  await page.goto("/about");
  await page.getByLabel("NOMBRE").fill(name);
  await page.getByLabel("CORREO ELECTRÓNICO").fill(email);
  await page.getByLabel("MENSAJE").fill(msg);
}
const submit = (page: Page) => page.getByRole("button", { name: /ENVIAR MENSAJE/ }).click();
const alert = (page: Page) => page.locator(".contact-form").getByRole("alert");

test("un campo vacío sacude y explica el motivo", async ({ page }) => {
  await fill(page, "px_kai", "kai@vault.gg", "   ");
  await submit(page);
  await expect(alert(page)).toHaveText("Completa todos los campos.");
  await expect(page.locator(".contact-form")).toHaveClass(/shake/);
});

test("un correo mal formado no se acepta", async ({ page }) => {
  await fill(page, "px_kai", "kai@vault");
  await submit(page);
  await expect(alert(page)).toHaveText("Escribe un correo válido.");
});

test("sin API key muestra error y conserva lo escrito", async ({ page }) => {
  await fill(page);
  await submit(page);
  await expect(alert(page)).toContainText("No pudimos enviar");
  await expect(page.getByLabel("NOMBRE")).toHaveValue("px_kai");
  await expect(page.getByLabel("CORREO ELECTRÓNICO")).toHaveValue("kai@vault.gg");
  await expect(page.getByLabel("MENSAJE")).toHaveValue("Hola");
});

test("el honeypot responde éxito y permite reiniciar", async ({ page }) => {
  await fill(page);
  await page.locator('input[name="website"]').fill("bot", { force: true });
  await submit(page);
  await expect(page.locator(".terminal-success")).toContainText("GRACIAS, PX_KAI.");
  await page.getByRole("button", { name: "ENVIAR OTRO MENSAJE" }).click();
  await expect(page.getByLabel("NOMBRE")).toHaveValue("");
});

test("el botón se deshabilita mientras envía", async ({ page }) => {
  await fill(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/about", async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await submit(page);
  await expect(page.getByRole("button", { name: "ENVIANDO…" })).toBeDisabled();
  release();
  await expect(alert(page)).toBeVisible();
});

test("tab Acerca de va después de Salón de la Fama y queda activo", async ({ page, viewport }) => {
  const mobile = viewport!.width < 700;
  await page.goto("/");
  if (mobile) await page.getByRole("button", { name: "Menú" }).click();
  const menu = page.locator(mobile ? ".av-mobile-panel" : ".av-nav .links");
  await expect(menu.getByRole("link").nth(3)).toHaveText("Acerca de");
  await expect(menu.getByRole("link").nth(2)).toHaveText("Salón de la Fama");
  await menu.getByRole("link", { name: "Acerca de" }).click();
  await expect(page).toHaveURL("/about");
  await expect(menu.locator("a.active")).toHaveText("Acerca de");
});

test("sin scroll horizontal", async ({ page }) => {
  await page.goto("/about");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("captura visual de /about", async ({ page }) => {
  // Movimiento reducido: secciones .reveal visibles y sin animaciones.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot("about.png", { fullPage: true, animations: "disabled" });
});
