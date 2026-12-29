# 03 — "Acerca de" y formulario de contacto

**State:** Implemented
**Depends on:** SPEC 01, SPEC 02
**Date:** 2026-12-28

**Objective:** Agregar la página `/about` según `references/templates/home-about/about.jsx`, con un formulario de contacto que envía el mensaje al equipo por correo mediante Resend.

## Scope

**Incluido:**

- Ruta `/about` con hero, tres destacados con iconos pixel, divisor animado y sección de contacto, portados de `about.jsx`.
- Tab "Acerca de" en el Nav (escritorio y menú móvil), después de "Salón de la Fama".
- Estilos de la página portados desde `references/templates/home-about/styles.css` a `app/globals.css`, incluidas media queries y animaciones.
- Envío de un correo al equipo con nombre, correo y mensaje; `Reply-To` es el correo del visitante.
- Remitente `onboarding@resend.dev` (sin dominio verificado).
- Validación en el servidor, largos máximos y campo trampa (honeypot).
- Estados del formulario: inicial, enviando, éxito (terminal de la plantilla), inválido (sacudida) y fallo de envío.
- `.env.example` con las variables necesarias.
- Pruebas de Playwright que no envían correos.

**Fuera de alcance:**

- Dominio propio verificado en Resend.
- Correo de confirmación al visitante.
- Rate limit, captcha u otra protección contra abuso.
- Guardar los mensajes en una base de datos.
- Plantillas HTML de correo (se envía texto plano).
- Cambios en otras pantallas.

## Data model

Sin persistencia. Tipos nuevos en `app/about/actions.ts`:

```ts
export type ContactState =
  | { status: "idle" }
  | { status: "sent"; name: string }
  | { status: "invalid" | "error"; message: string };
```

| Campo del formulario | Regla (servidor, tras `trim`) |
| --- | --- |
| `name` | obligatorio, máximo 60, sin saltos de línea |
| `email` | obligatorio, máximo 120, formato `algo@algo.algo` |
| `msg` | obligatorio, máximo 2000 |
| `website` (honeypot, oculto) | debe llegar vacío |

Variables de entorno, solo de servidor (sin prefijo `NEXT_PUBLIC_`):

```bash
RESEND_API_KEY=      # API key de Resend
CONTACT_TO_EMAIL=    # destino; sin dominio verificado, el correo de la cuenta Resend
```

## Implementation plan

Antes de escribir código Next.js, leer en `node_modules/next/dist/docs/` las guías de Server Actions, formularios y variables de entorno (ver `AGENTS.md`). Para la interfaz, usar `/frontend-design` (ver `CLAUDE.md`), con la plantilla como fuente de verdad visual.

1. Crear `app/about/page.tsx` con el hero, los destacados y el divisor. Reutilizar `components/Reveal.tsx` para la aparición al hacer scroll. Poner los iconos SVG en `components/`.
2. Agregar el tab "Acerca de" en `components/Nav.tsx` (escritorio y móvil).
3. Portar a `app/globals.css` los estilos de `about.jsx` que no existan todavía.
4. Crear `app/about/actions.ts` (`"use server"`): valida los campos y envía con `fetch` a `POST https://api.resend.com/emails` (asunto `[Arcade Vault] Mensaje de <name>`, cuerpo en texto plano).
   - Honeypot con contenido: devolver `sent` sin enviar.
   - Falta una variable de entorno, fallo de red o respuesta no 2xx: registrar el detalle en el log del servidor y devolver `error` con un mensaje genérico.
5. Crear `components/ContactForm.tsx` (client component) con `useActionState`: botón deshabilitado mientras envía, terminal de éxito, sacudida si es inválido, mensaje de error visible (`role="alert"`) y los datos escritos conservados si falla. "Enviar otro mensaje" reinicia el formulario.
6. Crear `.env.example` y agregar `!.env.example` en `.gitignore`. El usuario pone sus valores en `.env.local`.
7. Escribir `tests/e2e/about.spec.ts` y, en `playwright.config.ts`, arrancar el servidor de pruebas con `RESEND_API_KEY` vacía para que nunca envíe. Generar la baseline después de que el usuario apruebe la comparación con la plantilla.
8. Con `.env.local` completo, hacer un envío real a mano y confirmar que el correo llega.

## Acceptance criteria

- [x] `npm run build` y `npm run lint` terminan sin errores.
- [x] `/about` muestra hero, tres destacados, divisor y contacto en el orden de la plantilla.
- [x] "Acerca de" aparece después de "Salón de la Fama" en el Nav y el menú móvil, activo solo en `/about`.
- [x] Un envío con un campo vacío o un correo mal formado sacude el formulario, muestra el motivo y no envía.
- [x] Sin `RESEND_API_KEY`, un envío válido muestra el error y conserva lo escrito.
- [x] Con el honeypot lleno, la acción responde éxito y no llama a Resend.
- [x] Mientras envía, el botón está deshabilitado.
- [x] Un envío real llega a `CONTACT_TO_EMAIL` con nombre, correo y mensaje, y "Responder" apunta al visitante.
- [x] La terminal de éxito aparece solo cuando Resend responde 2xx (o cae en el honeypot) y muestra el nombre en mayúsculas.
- [x] La API key no aparece en el bundle del cliente (`grep` en `.next/static` sin resultados) ni en git.
- [x] En 390 px de ancho `/about` no tiene scroll horizontal.
- [x] `npm run test:e2e` pasa dos veces seguidas, en escritorio y móvil, sin enviar correos.
- [x] El usuario aprobó la comparación lado a lado contra la plantilla antes de fijar la baseline.

## Decisions taken and discarded

- **Sin dominio verificado** — remitente `onboarding@resend.dev` y destino por variable de entorno. Con dominio se cambia el remitente.
- **Solo correo al equipo** — el acuse al visitante exige dominio y permitiría mandar correos a terceros.
- **Honeypot, validación y largos máximos** — se descartan rate limit en memoria y captcha.
- **Server Action en lugar de Route Handler** — el único consumidor es este formulario.
- **`fetch` en lugar del SDK `resend`** — es una sola petición; no justifica una dependencia.
- **Playwright sin envío real** — no gasta cuota; el envío real se verifica una vez a mano.

## Identified risks

- **Abuso del formulario:** un bot que ignore el honeypot puede agotar la cuota de Resend. Se acepta; agregar rate limit o captcha si ocurre.
- **Destino distinto de la cuenta Resend:** sin dominio verificado, Resend rechaza el envío. El formulario muestra error y el detalle queda en el log.
- **Pruebas contra un servidor con key real:** las pruebas deben usar su propio servidor con la key vacía, sin reutilizar uno ya abierto.
