# 02 — Home "Inicio"

**State:** Implemented
**Depends on:** SPEC 01
**Date:** 2026-12-28

**Objective:** Agregar el home "Inicio" como ruta raíz según `references/templates/home-about/`, mover la biblioteca a `/games` y verificar el resultado con pruebas visuales de Playwright.

## Scope

**Incluido:**

- Nueva pantalla de Inicio en `/`, portada de `home.jsx`: hero con siluetas flotantes, "¿Por qué Arcade Vault?", preview de 6 juegos, stats, actividad en vivo, precios con FAQ y CTA final.
- Biblioteca movida de `/` a `/games`, sin cambios visuales ni de comportamiento.
- Nav (escritorio y menú móvil): tabs "Inicio" (`/`), "Biblioteca" (`/games`) y "Salón de la Fama". El logo lleva a `/`.
- Tab activo: "Inicio" solo en `/`; "Biblioteca" en `/games`, `/games/[id]` y `/games/[id]/play`.
- Enlaces y redirecciones:
  - "Volver a la biblioteca" (detalle, salón de la fama, reproductor) → `/games`.
  - Login, "jugar como invitado" y cerrar sesión → `/` (sin cambios de código en esas redirecciones).
- Destinos del home: "Explorar juegos", "Ver todos los juegos" e "Insertar moneda" → `/games`; "Crear cuenta" y "Empezar gratis" → `/login`; "Ver salón" → `/hall-of-fame`; cada mini tarjeta → `/games/[id]`.
- Estilos del home portados desde `references/templates/home-about/styles.css` a `app/globals.css`, incluidas sus media queries y animaciones.
- Animación de aparición al hacer scroll (`.reveal` con `IntersectionObserver`).
- Pruebas visuales con `@playwright/test`, versionadas en git.

**Fuera de alcance:**

- Página "Acerca de" (`about.jsx`), su tab y el formulario de contacto: irán en otra spec.
- Datos reales: puntuaciones, top de jugadores y stats del home son mock estático.
- Comparación automática de píxeles contra la plantilla.
- Pruebas de Playwright para las demás pantallas y CI.
- Rediseño del Nav, el footer o las pantallas de SPEC 01.

## Data model

Sin persistencia nueva. En `lib/data.ts` se agregan los datos mock del home, copiados literalmente de `home.jsx`:

```ts
export type NeonColor = Game["color"];

export const RECENT_SCORES: { player: string; game: string; score: number; ago: string; color: NeonColor }[]; // 7 filas
export const TOP_TODAY: { player: string; score: number }[]; // 5 filas, ya ordenadas
```

- El preview usa `GAMES.slice(0, 6)`.
- Los textos de features, stats, precios y FAQ viven en la página del home.
- El stat "12+ JUEGOS" de la plantilla muestra en su lugar la cantidad real del catálogo (`GAMES.length`, hoy 8, sin "+").

## Implementation plan

Antes de escribir código Next.js, leer la guía correspondiente en `node_modules/next/dist/docs/` (ver `AGENTS.md`). Para la interfaz, usar `/frontend-design` (ver `CLAUDE.md`), con la plantilla como fuente de verdad visual.

1. Mover `app/page.tsx` a `app/games/page.tsx`. Actualizar los enlaces "volver a la biblioteca" en `app/games/[id]/page.tsx`, `app/hall-of-fame/page.tsx` y `components/GamePlayer.tsx`. Dejar en `app/page.tsx` un título provisional.
2. Actualizar `components/Nav.tsx` (escritorio y móvil) con el tab "Inicio", la nueva ruta de "Biblioteca" y la regla de tab activo.
3. Agregar `RECENT_SCORES` y `TOP_TODAY` a `lib/data.ts`.
4. Portar a `app/globals.css` los estilos del home que no existan todavía.
5. Construir `app/page.tsx` con las secciones de `home.jsx`. Extraer a `components/` solo lo que necesite ser client component (el `reveal`) o lo que ensucie la página (siluetas e iconos SVG).
6. Instalar `@playwright/test`, crear `playwright.config.ts` (proyectos escritorio 1440×900 y móvil 390×844, `webServer` con `npm run build && npm run start`) y el script `test:e2e`.
7. En `.gitignore`, quitar `/tests/e2e/**` e ignorar `/test-results/` y `/playwright-report/`.
8. Escribir `tests/e2e/home.spec.ts`: captura de página completa del home, con movimiento reducido o animaciones desactivadas y todas las secciones `.reveal` ya visibles; más pruebas de navegación de tabs y CTAs.
9. Comparar lado a lado la app con `arcade-vault-standalone.html` en ambos viewports, corregir diferencias y solo entonces generar la baseline.

## Acceptance criteria

- [x] `npm run build` y `npm run lint` terminan sin errores. (El build de Next 16.4.2 aborta de forma alterna por su aviso de seguridad; pasa al reintentar.)
- [x] `/` muestra las 7 secciones del home en el orden de la plantilla.
- [x] El stat de juegos del home muestra `GAMES.length`, no "12+".
- [x] `/games` muestra la biblioteca con búsqueda y filtros funcionando como antes.
- [x] El Nav y el menú móvil muestran "Inicio", "Biblioteca" y "Salón de la Fama", en ese orden.
- [x] "Inicio" está activo solo en `/`; "Biblioteca" está activo en `/games`, `/games/[id]` y `/games/[id]/play`.
- [x] Cada CTA y mini tarjeta del home navega al destino listado en Scope.
- [x] Ningún botón "volver a la biblioteca" lleva a `/`.
- [x] Login, invitado y cerrar sesión terminan en `/`.
- [x] En 390 px de ancho el home no tiene scroll horizontal.
- [x] `npm run test:e2e` pasa dos veces seguidas sin cambios, en escritorio y móvil.
- [x] El usuario aprobó la comparación lado a lado contra la plantilla antes de fijar la baseline.
- [x] Las specs y capturas de `tests/e2e/` aparecen como archivos versionables en `git status`.

## Decisions taken and discarded

- **Solo Inicio; "Acerca de" queda fuera** — decisión del usuario, para mantener la spec acotada.
- **Baseline propia con `toHaveScreenshot`** — se descartó el diff de píxeles contra la plantilla (frágil por fuentes y animaciones) y las capturas solo para revisión humana (nunca fallan). El parecido con la plantilla se aprueba una vez a ojo; después la baseline detecta regresiones.
- **Login, invitado y logout siguen yendo a `/`** — decisión del usuario: ahora aterrizan en Inicio.
- **Tests versionados** — se quita la exclusión de `tests/e2e` en `.gitignore`.
- **Sin redirect de compatibilidad para la antigua raíz** — `/` sigue existiendo, con otro contenido.

## Identified risks

- **Capturas inestables** por animaciones, `reveal` y carga de fuentes: esperar `document.fonts.ready`, desactivar animaciones y recorrer la página antes de capturar.
- **Baselines dependientes del sistema operativo:** se generan en Linux (WSL2); en otro SO habrá que regenerarlas.
- **`cacheComponents` activo:** revisar en la documentación local cómo afecta a las páginas y a `usePathname` antes de construir.
