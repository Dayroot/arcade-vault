# 07 — Juego Tetris

**State:** Implemented
**Depends on:** 05, 06
**Date:** 2026-12-31

**Objective:** Hacer jugable el juego de `references/started-games/03-tetris/` en `/games/tetris/play`, integrado al reproductor, al catálogo y al ranking de la plataforma.

## Scope

**Incluido:**

- Port de `game.js` a TypeScript con las mismas reglas: tablero de 10×20, rotación horaria con desplazamiento de pared, bajada suave, caída instantánea, pieza fantasma, siguiente pieza, puntos, niveles y velocidades.
- Las 8 piezas de la referencia, incluida la «tuerca» (anillo de 3×3 con hueco central), todas con la misma probabilidad.
- HUD dibujado solo en el canvas: puntos, líneas, nivel, siguiente pieza y controles.
- Reproductor preparado para varios juegos: registro de motores en lugar del `if` por `id` de la spec 05.
- Fila en el Supabase remoto, con lo que el juego aparece en catálogo, ficha, home y salón de la fama.
- Pruebas e2e del juego y actualización de las que dependen del tamaño del catálogo.

**Fuera de alcance:**

- De la referencia: tecla P, botón de reinicio propio, tema claro y su `localStorage`. La pausa y el reinicio son de React.
- Del clásico: guardar pieza (*hold*), giro antihorario, bolsa de 7 piezas, retardo de fijación, T-spins, combos y animación al limpiar líneas.
- Sonido y controles táctiles o de gamepad.
- Cambios de esquema, vistas o políticas en Supabase, y cambios en el cálculo del ranking.
- Cambios en `references/`.

## Data model

Una fila nueva en `public.games`. El esquema no cambia.

| Campo        | Valor |
| ------------ | ----- |
| `id`         | `tetris` |
| `title`      | `TETRIS` |
| `short`      | Encaja las piezas y limpia líneas antes de llegar al techo. |
| `long`       | Mueve con ← →, rota con ↑ o X, baja con ↓ y suelta con Espacio. Limpiar 1, 2, 3 o 4 líneas vale 100, 300, 500 u 800 puntos por tu nivel. Cada 10 líneas subes de nivel y todo cae más rápido. Cuidado con la tuerca: su hueco central complica cualquier fila. |
| `cat`        | `PUZZLE` |
| `cover`      | `cover-tetro` |
| `color`      | `cyan` |
| `playable`   | `true` |
| `sort_order` | máximo actual más uno (10 si el catálogo no ha cambiado) |

Se aplica con la migración `add_tetris_game` y el mismo SQL se guarda en `supabase/migrations/<version>_add_tetris_game.sql`.

Contrato del motor, en `lib/games/tetris.ts`:

```ts
export type TetrisState = {
  score: number;
  lines: number;
  level: number;
  status: "playing" | "gameover";
};

export function createTetris(
  canvas: HTMLCanvasElement,
  callbacks: { onStateChange: (state: TetrisState) => void },
): { setPaused: (paused: boolean) => void; end: () => void; restart: () => void; destroy: () => void };
```

## Game rules

**Controles**

| Tecla   | Acción |
| ------- | ------ |
| ← →     | Mover una columna |
| ↑ o X   | Rotar en sentido horario; si choca, prueba desplazamientos de −1, +1, −2 y +2 columnas |
| ↓       | Bajar una fila; si no puede bajar, fija la pieza |
| Espacio | Caída instantánea y fijación |

**Puntos**

| Acción | Puntos |
| ------ | ------ |
| Bajada suave | 1 por fila |
| Caída instantánea | 2 por fila |
| 1 / 2 / 3 / 4 líneas | 100 / 300 / 500 / 800 × nivel previo a la limpieza |

- **Nivel:** `floor(líneas / 10) + 1`.
- **Velocidad:** una fila cada `max(100, 1000 − (nivel − 1) × 90)` ms.
- **Derrota:** la pieza nueva choca al aparecer. No hay vidas ni victoria.

**Pantalla:** canvas lógico de 800×600. El tablero de 300×600 (celdas de 30) va centrado, de x = 250 a x = 550. A la izquierda, puntos, líneas y nivel; a la derecha, siguiente pieza y controles.

**Colores**

| Pieza | Color | Pieza | Color |
| ----- | ----- | ----- | ----- |
| I | `--cyan` | Z | `--magenta` |
| O | `--yellow` | J | `#4d7cff` |
| T | `#aa00ff` | L | `#ff7700` |
| S | `--green` | Tuerca | `#9e9e9e` |

La plataforma solo define cuatro colores neón. Morado y naranja son los de `cover-tetro`; el gris es el de la referencia.

## Implementation plan

1. Generalizar el reproductor: crear `lib/games/index.ts`, renombrar `AsteroidsCanvas.tsx` a `GameCanvas.tsx` y `.asteroids-canvas` a `.game-canvas`, cambiar `isAsteroids` por `hasEngine` en `GamePlayer.tsx`, y renombrar `asteroides.spec.ts` a `player.spec.ts`, parametrizado por `id`. Comprobar que Asteroides no cambia.
2. Crear `lib/games/tetris.ts` y registrarlo en `lib/games/index.ts` con su `label` accesible.
3. Reutilizar la portada `.cover-tetro`, que ya existe en `app/globals.css`.
4. Pruebas: añadir `tetris` a `player.spec.ts`; crear `tetris.spec.ts` (pulsar ↓ tres veces, FIN, y el modal muestra 3); actualizar `home.spec.ts` (stat: 2) y `leaderboard.spec.ts` (2 filas, 2 jugables, pestaña `TETRIS`).
5. Con `npx tsc --noEmit` y `npm run lint` sin errores, insertar la fila en Supabase y guardar la migración.
6. Ejecutar `npm run build`, `npm run lint` y `npm run test:e2e`, regenerar la captura del home y jugar una partida manual sin guardar la puntuación.

## Acceptance criteria

- [x] `/games` muestra 2 juegos; `TETRIS` aparece con el filtro `PUZZLE` y abre su ficha.
- [x] El salón de la fama tiene la pestaña `TETRIS`.
- [x] En `/games/tetris/play` funcionan ← →, ↑, X, ↓ y Espacio, y la página no hace scroll.
- [x] Mantener Espacio suelta una sola pieza.
- [x] Puntos, niveles y velocidades coinciden con la referencia.
- [x] Salen las 8 piezas, y la fantasma y la siguiente pieza coinciden con lo que ocurre.
- [x] Puntos, líneas y nivel aparecen una sola vez, dentro del canvas.
- [x] PAUSA congela el juego y REANUDAR continúa sin saltos.
- [x] FIN, o llegar al techo, muestra `GAME OVER` en el canvas y abre el modal con la puntuación real.
- [x] Guardar envía `{ game_id: "tetris", player, score }` a Supabase (insert interceptado en las pruebas).
- [x] «JUGAR DE NUEVO» empieza con el tablero vacío, 0 puntos, 0 líneas y nivel 1.
- [x] Al salir y volver hay un solo bucle de juego y no queda el modal anterior.
- [x] En 390 px de ancho no hay scroll horizontal.
- [x] Asteroides se comporta igual que antes.
- [x] La migración local y la remota tienen la misma versión.
- [x] `npm run build`, `npm run lint` y `npm run test:e2e` terminan sin errores.

## Decisions taken and discarded

- **Conservar la tuerca** — decisión del usuario: port fiel a la referencia.
- **Nombre `TETRIS`** — decisión del usuario, frente a `CAÍDA`, el nombre del juego maqueta.
- **Reutilizar `cover-tetro`** — ya representa piezas encajadas; no se diseña otra portada.
- **Registro de motores** — la spec 05 aplazó la generalización hasta el segundo juego, que es este.
- **Espacio ignora la repetición del teclado** — corrige un defecto de la referencia: mantenerlo pulsado soltaba varias piezas seguidas. Mover, bajar y rotar conservan la repetición.
- **El tiempo sobrante pasa a la caída siguiente** — la referencia lo ponía a cero, y la velocidad dependía de los Hz de la pantalla.
- **Sin ajuste de escala de puntos** — las reglas dan valores de miles o decenas de miles, comparables a los de Asteroides.

## Identified risks

- **Marca registrada:** «Tetris» es una marca. No afecta a una práctica local, pero conviene cambiar `title` antes de publicar la plataforma.
- **Catálogo compartido:** la fila es visible para todos en cuanto se inserta, aunque el código aún no esté desplegado. Sin el código, la ficha abriría un reproductor sin juego.
- **Repetición del teclado:** la velocidad al mantener ← → depende del sistema operativo, igual que en la referencia.
- **Móvil sin teclado:** el juego se ve, pero no se puede jugar hasta la spec de controles táctiles.
