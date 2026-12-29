import { defineConfig } from "@playwright/test";

const port = 3100;

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    // El aviso de seguridad de Next 16.4.2 aborta el build de forma alterna; reintentar. Quitar al actualizar Next.
    command: `(npm run build || npm run build) && npm run start -- -p ${port}`,
    url: `http://localhost:${port}`,
    timeout: 180_000,
    // Key vacía: las pruebas nunca envían correos (gana sobre .env.local).
    env: { RESEND_API_KEY: "", CONTACT_TO_EMAIL: "" },
  },
});
