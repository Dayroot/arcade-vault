# 01 — UI MVP Screens

**State:** Aprobado
**Depends on:** —
**Date:** 2026-11-05

**Objective:** Portar las 5 pantallas de `references/templates/` (biblioteca, detalle, reproductor, auth, salón de la fama) a Next.js 16 App Router con TypeScript y Tailwind v4, como maqueta visual completa sin lógica de juego real.

## Scope

**Incluido:**

- Layout global (`app/layout.tsx`) con `Nav` (client component), footer, estilos globales.
- 5 rutas/pantallas:
  - `/` — Biblioteca (grid de juegos, búsqueda, filtro por categoría).
  - `/games/[id]` — Detalle del juego (ficha, tags, stats, leaderboard top 10).
  - `/games/[id]/play` — Reproductor: mockup estático (HUD con valores fijos, arena CRT decorativa, sin bucle de juego), con modal "FIN DEL JUEGO" funcional que guarda en `localStorage`.
  - `/login` — Auth (tabs iniciar sesión / crear cuenta, invitado, login mock).
  - `/hall-of-fame` — Salón de la fama (podio top 3, tabla, fila "tu mejor marca" si hay sesión).
- Datos mock (`GAMES`, `CATS`, `PLAYERS`, `seededScores`) portados a TypeScript.
- Sesión de usuario mock vía `localStorage` (`av_user`), persistida entre rutas (reemplaza el estado `route`/`user` de `app.jsx`, ya que ahora la navegación es por URL real).
- Guardado de puntuación mock vía `localStorage` (`av_scores`).
- Estilos: `styles.css` portado casi tal cual a `app/globals.css` (clases custom `.btn`, `.card`, `.chip`, `.pixel`, variables de tema neón, etc.), convive con Tailwind v4.
- Menú móvil (hamburguesa) del `Nav`.

**Explícitamente fuera de alcance:**

- Cualquier lógica de juego real (los 8 juegos del catálogo: Bloque Buster, Caída, Serpentina, Glotón, Invasores, Rocas, Ranaria, Duelo Pixel). El reproductor es solo maqueta visual.
- Backend/API real de autenticación o puntuaciones — todo es mock en `localStorage`, sin persistencia servidor.
- Sistema de créditos/monedas funcional (el contador "CRÉDITOS · 03" del Nav queda como valor fijo decorativo, igual que en el template).
- Login social (Google/GitHub) funcional — los botones quedan visuales, sin integración real.
- Tests automatizados (no hay test runner configurado en el proyecto).
- Responsive refinement más allá de lo que ya cubre `styles.css` (se porta el breakpoint/mobile-panel existente, no se diseña nuevo).

## Data model

Nuevo archivo `lib/data.ts` con tipos y datos, sin servidor ni base de datos:

```ts
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export type Game = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: GameCategory;
  cover: string; // clase CSS de fondo (cover-bricks, cover-tetro, ...)
  color: "cyan" | "magenta" | "green" | "yellow";
  best: number;
  plays: string;
};

export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string;
};

export type SessionUser = {
  name: string;
};
```

- `GAMES: Game[]`, `CATS: string[]`, `PLAYERS: string[]` — copiados de `data.jsx`.
- `seededScores(seed: number, count?: number): ScoreRow[]` — misma función determinista, portada a TS.
- Sesión (`SessionUser | null`) y puntuaciones guardadas no se modelan como archivo de datos: viven únicamente en `localStorage` del navegador (`av_user`, `av_scores`), leídas/escritas desde client components (`Nav`, página de login, página de reproductor).

## Implementation plan

1. Crear `lib/data.ts` con los tipos y datos mock portados de `data.jsx` (incluye `seededScores`).
2. Reemplazar `app/globals.css` con el contenido de `references/templates/styles.css` (ajustar únicamente lo necesario para que compile con el pipeline Tailwind v4 / Turbopack del proyecto; mantener clases y variables igual).
3. Crear `components/Nav.tsx` (client component) portando `nav.jsx`: logo, links activos por ruta (`usePathname`), sesión leída de `localStorage`, menú móvil.
4. Actualizar `app/layout.tsx`: importar `globals.css`, renderizar `<Nav />` + `<main>{children}</main>` + footer, igual que el `<React.Fragment>` de `app.jsx`.
5. Crear `app/page.tsx` (Biblioteca): portar `biblioteca.jsx` (`GameCard` + `Library`), búsqueda y filtro por categoría en client component, navegación con `next/link` o `useRouter` hacia `/games/[id]`.
6. Crear `app/games/[id]/page.tsx` (Detalle): portar `detalle.jsx`, buscar juego por `id` en `GAMES`, leaderboard con `seededScores`, botón "JUGAR AHORA" → `/games/[id]/play`.
7. Crear `app/games/[id]/play/page.tsx` (Reproductor mockup): HUD con valores fijos (puntuación 0, 3 vidas, nivel 1), arena CRT decorativa estática (sin `setInterval`), botones PAUSA/FIN/SALIR visuales (FIN abre el modal), modal "FIN DEL JUEGO" funcional: input de iniciales + botón "GUARDAR PUNTUACIÓN" que escribe `{ game, score, name, at }` en `localStorage.av_scores`.
8. Crear `app/login/page.tsx` (Auth): portar `auth.jsx`, tabs iniciar sesión/crear cuenta, submit mock que guarda `{ name }` en `localStorage.av_user` y redirige a `/`, botón invitado, botones sociales decorativos.
9. Crear `app/hall-of-fame/page.tsx` (Salón de la fama): portar `salon.jsx`, tabs por juego, podio top 3, tabla completa, fila "tu mejor marca" si hay sesión en `localStorage`.
10. Recorrer las 5 rutas en el navegador verificando paridad visual con `references/templates/` y que login/logout, guardar puntuación y filtros funcionen.

## Acceptance criteria

- [x] `npm run build` compila sin errores de TypeScript ni de lint.
- [x] `/` muestra el grid de 8 juegos, el buscador filtra por título y los chips filtran por categoría.
- [x] `/games/[id]` muestra la ficha correcta para cada uno de los 8 `id` de `GAMES` y un leaderboard de 10 filas.
- [x] `/games/[id]/play` muestra el HUD y la arena CRT sin ningún valor que cambie solo (sin `setInterval`/lógica de juego); el botón FIN abre el modal de fin de juego.
- [x] Guardar puntuación desde el modal persiste una entrada en `localStorage.av_scores` y lo refleja un toast "PUNTUACIÓN GUARDADA".
- [x] `/login` permite loguear con cualquier usuario/contraseña (mock), guarda `av_user` en `localStorage` y redirige a `/`; "JUGAR COMO INVITADO" también redirige sin loguear.
- [x] Tras loguear, el Nav muestra el nombre de usuario y un botón de salir que limpia `av_user`.
- [x] `/hall-of-fame` muestra podio + tabla por cada juego seleccionado en los tabs, y la fila "tu mejor marca" solo aparece con sesión activa.
- [x] El menú móvil (hamburguesa) abre/cierra el panel lateral en viewport angosto.
- [x] La apariencia visual (colores, tipografías, efectos neón/CRT) coincide con `references/templates/` al recorrer las 5 pantallas.

## Decisions taken and discarded

- **Rutas por pantalla en vez de SPA con hash routing** — decisión del usuario: usar App Router de forma convencional (`/games/[id]`, etc.) en vez de replicar el patrón `location.hash` + estado `route` del template, que no es idiomático en Next.js App Router.
- **Reproductor como mockup estático, no simulación** — el pedido original excluye explícitamente la implementación de juegos; se descarta mantener el `setInterval` que incrementaba el score aleatoriamente en `reproductor.jsx`, para no sugerir una lógica de juego que no existe.
- **Modal de guardar puntuación se mantiene funcional** — aunque el reproductor es mockup, el flujo de guardar en `localStorage` se conserva para no dejar una interacción de UI a medias (input + botón sin efecto).
- **CSS portado casi literal en vez de reescrito en utilidades Tailwind** — se prioriza fidelidad visual y menor riesgo sobre "pureza" de Tailwind; Tailwind v4 y CSS plano convivien sin conflicto en este proyecto (ya configurado vía `@tailwindcss/turbopack`).
- **Slugs de ruta en inglés** (`/games/[id]`, `/games/[id]/play`, `/hall-of-fame`) aunque el contenido de la UI está en español — decisión explícita del usuario, más convencional en código Next.js.
- **Sin backend ni base de datos** — toda persistencia (sesión, puntuaciones) queda en `localStorage` del navegador, igual que el template original; no se introduce API routes ni DB para este MVP visual.
