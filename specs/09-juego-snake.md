# 09 — Juego Snake

**State:** Implemented
**Depends on:** 05, 06, 07, 08
**Date:** 2027-01-01

**Objective:** Crear un juego de Snake jugable en `/games/snake/play`, integrado al reproductor, al catálogo y al ranking de la plataforma. No hay juego de referencia: solo las frutas de `references/source-assets/snake-assets/`.

## Scope

**Incluido:**

- Motor propio en TypeScript: serpiente en cuadrícula, frutas, crecimiento, muros mortales y velocidad creciente.
- Las 22 frutas en pixel art (fila central de `fruits.png`), con la imagen copiada a `public/games/snake/`.
- Serpiente y tablero dibujados en el canvas con los colores neón de la plataforma.
- HUD dibujado solo en el canvas: puntos, nivel y longitud.
- Fila en el Supabase remoto, con lo que el juego aparece en catálogo, ficha, home y salón de la fama.
- Pruebas e2e del juego y actualización de las que dependen del tamaño del catálogo.

**Fuera de alcance:**

- Atravesar los bordes, obstáculos dentro del tablero, fruta bonus, varias frutas a la vez y selector de nivel.
- Los otros dos estilos de fruta de la imagen.
- Sonido.
- Controles táctiles o de gamepad.
- Cambios de esquema, vistas o políticas en Supabase, y cambios en el cálculo del ranking.
- Cambios en `references/`.

## Data model

Una fila nueva en `public.games`. El esquema no cambia.

| Campo        | Valor |
| ------------ | ----- |
| `id`         | `snake` |
| `title`      | `SNAKE` |
| `short`      | Come frutas y crece sin chocar con los muros ni con tu cola. |
| `long`       | Gira con las flechas o con WASD. Cada fruta te alarga una casilla y vale 10 puntos por tu nivel. Cada 5 frutas subes de nivel y vas más rápido. Chocar con un muro o morder tu cola termina la partida. Frutas de Google Snake. |
| `cat`        | `ARCADE` |
| `cover`      | `cover-snake` |
| `color`      | `green` |
| `playable`   | `true` |
| `sort_order` | máximo actual más uno (12 si el catálogo no ha cambiado) |

Se aplica con la migración `add_snake_game` y el mismo SQL se guarda en `supabase/migrations/<version>_add_snake_game.sql`.

Contrato del motor, en `lib/games/snake.ts`:

```ts
export type SnakeState = {
  score: number;
  level: number;
  length: number;
  status: "playing" | "gameover";
};

export function createSnake(
  canvas: HTMLCanvasElement,
  callbacks: { onStateChange: (state: SnakeState) => void },
): {
  setPaused: (paused: boolean) => void;
  end: () => void;
  restart: () => void;
  destroy: () => void;
};
```

El contrato común de `lib/games/index.ts` y `GamePlayer.tsx` no cambian. Solo se registra el motor.

## Reglas del juego

**Controles**

| Tecla     | Acción |
| --------- | ------ |
| ← ↑ → ↓   | Girar en esa dirección |
| A W D S   | Lo mismo |

- No se puede girar 180°: esa pulsación se ignora.
- Se guardan hasta 2 giros pendientes y se aplica uno por casilla, para que dos pulsaciones rápidas no se pierdan.

**Tablero:** canvas de 800×600. Cuadrícula de 24×16 casillas de 32 px (768×512) con origen en (16, 72). La franja superior es para el HUD.

**Partida**

- **Inicio:** serpiente de 3 casillas con la cabeza en la columna 6, fila 8 (contando desde 0), mirando a la derecha. Espera quieta con el aviso `PULSA UNA FLECHA PARA EMPEZAR`. Arranca con →, ↑ o ↓, o su tecla WASD; ← se ignora.
- **Primera fruta:** siempre en la columna 12, fila 8, delante de la serpiente. Las demás salen en una casilla libre al azar.
- **Fruta:** hay una en el tablero, con un dibujo al azar entre los 22. Todas valen lo mismo.
- **Crecimiento:** una casilla por fruta.
- **Puntos:** 10 × nivel, con el nivel anterior a comer esa fruta.
- **Nivel:** empieza en 1 y sube uno cada 5 frutas.
- **Derrota:** chocar con un muro o con el propio cuerpo. Hay una sola vida. Entrar en la casilla que la cola deja libre en ese mismo paso es válido.
- **Victoria:** llenar las 384 casillas. El canvas muestra `¡TABLERO COMPLETO!` y el puntaje, con `status: "gameover"`.

| Nivel | Velocidad | Puntos por fruta |
| ----- | --------- | ---------------- |
| 1 | 5 casillas/s | 10 |
| 2 | 6 casillas/s | 20 |
| 5 | 9 casillas/s | 50 |
| 12 o más | 16 casillas/s (tope) | 10 × nivel |

Comer 40 frutas da 1800 puntos. El máximo teórico, con el tablero lleno, es 147 070: cabe en el límite de la base.

**Colores:** serpiente en `--green`, con la cabeza más clara y ojos; borde del tablero en `--cyan`; texto blanco. Las frutas conservan los suyos.

## Implementation plan

1. Copiar `fruits.png` a `public/games/snake/`.
2. Crear `lib/games/snake.ts` y registrarlo en `lib/games/index.ts` con su `label` accesible. Primero movimiento y derrota; después frutas, puntos y niveles.
3. Rehacer la portada `.cover-snake` de `app/globals.css`: la heredada tenía un `background-image` inválido y solo mostraba el fondo.
4. Pruebas:
   - `player.spec.ts`: añadir `snake`.
   - `snake.spec.ts`: pulsar → come la primera fruta y, al chocar con el muro derecho, el modal se abre solo con la puntuación real.
   - `home.spec.ts` (stat: 4) y `leaderboard.spec.ts` (4 filas, 4 jugables, pestaña `SNAKE`).
5. Con `npx tsc --noEmit` y `npm run lint` sin errores, insertar la fila en Supabase y guardar la migración.
6. Ejecutar `npm run build`, `npm run lint` y `npm run test:e2e`, regenerar la captura del home y jugar una partida manual sin guardar la puntuación.

## Acceptance criteria

- [x] `/games` muestra 4 juegos; `SNAKE` aparece con el filtro `ARCADE` y abre su ficha.
- [x] El salón de la fama tiene la pestaña `SNAKE`.
- [x] La serpiente espera quieta hasta la primera tecla válida.
- [x] Gira con las flechas y con WASD, ignora los giros de 180° y la página no hace scroll.
- [x] Dos giros rápidos seguidos se aplican en orden, uno por casilla.
- [x] Comer una fruta alarga la serpiente, suma 10 × nivel y coloca otra en una casilla libre.
- [x] Cada 5 frutas sube el nivel y la velocidad, hasta 16 casillas/s.
- [x] Las 22 frutas se ven completas, sin deformarse ni mostrar trozos de la vecina.
- [x] Chocar con un muro o con el cuerpo muestra `GAME OVER` en el canvas y abre el modal con la puntuación real. FIN hace lo mismo.
- [x] Puntos, nivel y longitud aparecen una sola vez, dentro del canvas.
- [x] PAUSA congela el juego, ignora los giros y REANUDAR continúa sin saltos.
- [x] Guardar envía `{ game_id: "snake", player, score }` a Supabase (insert interceptado en las pruebas).
- [x] Escribir las iniciales con W, A, S o D funciona y no afecta al juego.
- [x] «JUGAR DE NUEVO» empieza con 3 casillas, 0 puntos y nivel 1.
- [x] Al salir y volver hay un solo bucle de juego y no queda el modal.
- [x] En 390 px de ancho no hay scroll horizontal.
- [x] Asteroides, Tetris y Arkanoid se comportan igual que antes.
- [x] La migración local y la remota tienen la misma versión.
- [x] `npm run build`, `npm run lint` y `npm run test:e2e` terminan sin errores.

## Decisions taken and discarded

- **Muros mortales** — decisión del usuario, frente a atravesar los bordes.
- **10 × nivel, sin fruta bonus** — decisión del usuario. Premia aguantar a más velocidad.
- **Frutas en pixel art** — decisión del usuario, frente a la ilustración plana y las fotos.
- **Nombre `SNAKE`** — decisión del usuario, frente a `SERPENTINA`, el nombre del juego maqueta.
- **Recortes de `sprites.js`, sin sus nombres** — las 22 coordenadas son correctas, pero casi todos los nombres no: `orange` recorta el plátano y `apple`, la naranja. El motor guarda solo una lista de `x` y ancho.
- **Esperar la primera tecla** — sin espera, la serpiente choca con el muro en menos de 4 segundos, antes de que el jugador se sitúe.
- **Primera fruta fija** — enseña el objetivo y permite una prueba que no depende del azar.
- **Velocidad inicial de 5 casillas/s** — ajuste del usuario tras jugar: con 8, el arranque iba muy rápido. Se mantienen la subida por nivel y el tope.
- **Movimiento casilla a casilla** — es el aspecto clásico; la animación intermedia no cambia las reglas.

## Identified risks

- **Licencia de las frutas:** vienen de Google Snake a través de The Spriters Resource y sus derechos son de Google. Para una práctica local basta; conviene sustituirlas antes de publicar la plataforma. El crédito en la ficha no equivale a un permiso.
- **Dificultad:** la velocidad inicial ya se ajustó una vez; los niveles altos pueden necesitar otro ajuste.
- **Catálogo compartido:** la fila es visible para todos en cuanto se inserta, aunque el código aún no esté desplegado.
- **Móvil sin teclado:** el juego se ve, pero no se puede jugar hasta la spec de controles táctiles.
