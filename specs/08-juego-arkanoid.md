# 08 — Juego Arkanoid

**State:** Implemented
**Depends on:** 05, 06, 07
**Date:** 2026-12-31

**Objective:** Hacer jugable el juego de `references/started-games/04-arkanoid/` en `/games/arkanoid/play`, integrado al reproductor, al catálogo y al ranking de la plataforma.

## Scope

**Incluido:**

- Port de `game.js`, `levels.js` y `assets/spritesheet.js` a TypeScript con las mismas reglas: paleta con ratón o flechas, rebotes, 5 niveles, velocidades, 3 vidas, puntos y animación de explosión.
- Sprites y sonidos de la referencia, copiados a `public/games/arkanoid/`.
- Selector de nivel en la capa de pausa del reproductor, solo para juegos que lo declaren. Saltar de nivel pone la puntuación a 0.
- Botón SILENCIAR / ACTIVAR SONIDO en el reproductor, solo para juegos con sonido.
- Aviso de nivel superado entre niveles.
- HUD dibujado solo en el canvas: puntos, nivel y vidas.
- Fila en el Supabase remoto, con lo que el juego aparece en catálogo, ficha, home y salón de la fama.
- Pruebas e2e del juego y actualización de las que dependen del tamaño del catálogo.

**Fuera de alcance:**

- De la referencia: teclas P y Escape. La pausa y el reinicio son de React.
- Del clásico: cápsulas de mejora, enemigos, bloques de varios golpes, jefe final, saque manual y ángulo de rebote según el punto de impacto en la paleta. La referencia no los tiene.
- Sonido en los demás juegos, control de volumen y recordar el silencio entre visitas.
- Controles táctiles o de gamepad.
- Cambios de esquema, vistas o políticas en Supabase, y cambios en el cálculo del ranking.
- Cambios en `references/`.

## Data model

Una fila nueva en `public.games`. El esquema no cambia.

| Campo        | Valor |
| ------------ | ----- |
| `id`         | `arkanoid` |
| `title`      | `ARKANOID` |
| `short`      | Rebota la pelota y rompe todos los bloques en 5 niveles. |
| `long`       | Mueve la paleta con el ratón o con ← → y no dejes caer la pelota. Cada bloque vale 10 puntos y tienes 3 vidas para superar 5 niveles, cada uno más rápido que el anterior. En la pausa puedes saltar a otro nivel, pero tu puntuación vuelve a 0. Sprites de Petraheim. |
| `cat`        | `ARCADE` |
| `cover`      | `cover-bricks` |
| `color`      | `yellow` |
| `playable`   | `true` |
| `sort_order` | máximo actual más uno (11 si el catálogo no ha cambiado) |

Se aplica con la migración `add_arkanoid_game` y el mismo SQL se guarda en `supabase/migrations/<version>_add_arkanoid_game.sql`.

Contrato del motor, en `lib/games/arkanoid.ts`:

```ts
export type ArkanoidState = {
  score: number;
  lives: number;
  level: number;
  status: "playing" | "gameover";
};

export function createArkanoid(
  canvas: HTMLCanvasElement,
  callbacks: { onStateChange: (state: ArkanoidState) => void },
): {
  setPaused: (paused: boolean) => void;
  end: () => void;
  restart: () => void;
  goToLevel: (level: number) => void;
  setMuted: (muted: boolean) => void;
  destroy: () => void;
};
```

Cambios en el contrato común, `lib/games/index.ts`. Son opcionales, así que Asteroides y Tetris no cambian:

- `GameEngine.goToLevel?: (level: number) => void`
- `GameEngine.setMuted?: (muted: boolean) => void`
- `GameState.level?: number`
- `levels?: number` en la entrada de `ENGINES`: cuántos niveles ofrece la pausa.
- `sound?: boolean` en la entrada de `ENGINES`: muestra el botón de sonido.

## Game rules

**Controles**

| Entrada | Acción |
| ------- | ------ |
| Ratón sobre el canvas | La paleta se centra en el puntero |
| ← →     | Mover la paleta a 400 px/s |
| Botones 1–5 en la pausa | Saltar a ese nivel: puntos a 0, mismas vidas, y la partida se reanuda |

**Reglas**

- **Puntos:** 10 por bloque. Completar los 5 niveles da 2080 puntos, el máximo posible.
- **Vidas:** 3. Al caer la pelota se pierde una y la pelota sale de nuevo desde la paleta, sin espera.
- **Pelota:** 16×16, velocidad base (200, −300) px/s por el factor del nivel. La paleta solo invierte la velocidad vertical.
- **Bloques:** 64×24, en una cuadrícula de 10×6 con origen en (80, 80). Se rompe como máximo uno por frame.
- **Explosión:** 4 fotogramas en 150 ms.
- **Cambio de nivel:** al romper el último bloque de los niveles 1–4, el canvas muestra `¡NIVEL N SUPERADO!` durante 2 segundos. La paleta se mueve y la pelota espera sobre ella. Saltar desde la pausa no muestra el aviso.
- **Derrota:** quedarse sin vidas. **Victoria:** romper el último bloque del nivel 5; el canvas muestra `¡COMPLETASTE EL JUEGO!` y el puntaje, con `status: "gameover"`.

| Nivel | Patrón | Bloques | Velocidad |
| ----- | ------ | ------- | --------- |
| 1 | Parrilla completa | 60 | ×1.00 |
| 2 | Pirámide | 40 | ×1.10 |
| 3 | Ajedrez | 30 | ×1.21 |
| 4 | Filas con huecos | 39 | ×1.33 |
| 5 | Marco y cruz | 39 | ×1.46 |

**Pantalla:** canvas de 800×600, el mismo tamaño que la referencia. Puntos arriba a la izquierda, nivel al centro y vidas (pelotas) a la derecha.

**Colores:** los del spritesheet. El texto es blanco, como en los otros juegos.

## Implementation plan

1. Ampliar `lib/games/index.ts` con los campos opcionales y mostrar en `GamePlayer.tsx` el selector de nivel dentro de la capa de pausa, con botones `.chip`.
2. Copiar `spritesheet-breakout.png`, `ball-bounce.mp3` y `break-sound.mp3` a `public/games/arkanoid/`.
3. Crear `lib/games/arkanoid.ts` y registrarlo con su `label` accesible y `levels: 5`.
4. Reutilizar la portada `.cover-bricks`, que ya existe en `app/globals.css`.
5. Pruebas:
   - `player.spec.ts`: añadir `arkanoid` y comparar los puntos enviados con los del modal en vez de con 0. La pelota sale sola y rompe un bloque al cabo de 1 segundo.
   - `arkanoid.spec.ts`: romper un bloque suma 10; saltar al nivel 3 desde la pausa pone los puntos a 0 y marca el nivel 3.
   - `home.spec.ts` (stat: 3) y `leaderboard.spec.ts` (3 filas, 3 jugables, pestaña `ARKANOID`).
6. Con `npx tsc --noEmit` y `npm run lint` sin errores, insertar la fila en Supabase y guardar la migración.
7. Ejecutar `npm run build`, `npm run lint` y `npm run test:e2e`, regenerar la captura del home y jugar una partida manual sin guardar la puntuación.

## Acceptance criteria

- [x] `/games` muestra 3 juegos; `ARKANOID` aparece con el filtro `ARCADE` y abre su ficha.
- [x] El salón de la fama tiene la pestaña `ARKANOID`.
- [x] La paleta se mueve con el ratón y con ← →, sin salir del canvas, y la página no hace scroll.
- [x] Puntos, vidas, niveles y velocidades coinciden con la referencia.
- [x] Se ven los sprites y las explosiones, y suenan el rebote y la rotura.
- [x] Puntos, nivel y vidas aparecen una sola vez, dentro del canvas.
- [x] PAUSA congela el juego, la paleta ignora el ratón y REANUDAR continúa sin saltos.
- [x] La pausa ofrece los niveles 1–5 y marca el actual. Elegir uno lo carga, pone los puntos a 0 y reanuda.
- [x] Al superar un nivel aparece el aviso y la pelota espera 2 segundos sobre la paleta.
- [x] SILENCIAR corta el sonido y ACTIVAR SONIDO lo devuelve; el botón no aparece en Asteroides ni Tetris.
- [x] La pausa de Asteroides y Tetris no muestra el selector.
- [x] FIN, o perder las 3 vidas, muestra `GAME OVER` en el canvas y abre el modal con la puntuación real.
- [x] Completar el nivel 5 muestra el mensaje de victoria y abre el modal.
- [x] Guardar envía `{ game_id: "arkanoid", player, score }` a Supabase (insert interceptado en las pruebas).
- [x] «JUGAR DE NUEVO» empieza en el nivel 1 con 0 puntos y 3 vidas.
- [x] Al salir y volver hay un solo bucle de juego, no suena nada de la partida anterior y no queda el modal.
- [x] En 390 px de ancho no hay scroll horizontal y el selector de nivel cabe en la pantalla.
- [x] Asteroides y Tetris se comportan igual que antes.
- [x] La migración local y la remota tienen la misma versión.
- [x] `npm run build`, `npm run lint` y `npm run test:e2e` terminan sin errores.

## Decisions taken and discarded

- **Conservar los sprites** — decisión del usuario, frente a redibujar con formas neón. La hoja pide dar crédito a su autor, Petraheim; va en la descripción del juego.
- **Incluir los sonidos** — decisión del usuario. Es el primer juego con sonido.
- **Conservar el salto de nivel, a 0 puntos** — decisión del usuario. En la referencia se conservan los puntos, y repetir un nivel daría puntos infinitos para el ranking.
- **Selector en React, no en el canvas** — la capa de pausa de React tapa el canvas, y unos botones reales funcionan con teclado y lector de pantalla.
- **Nombre `ARKANOID`** — decisión del usuario, frente a `BLOQUE BUSTER`, el nombre del juego maqueta.
- **Reutilizar `cover-bricks`** — ya representa un muro de bloques; no se diseña otra portada.
- **Rebote de ángulo fijo** — port fiel. En una simulación con paleta perfecta, 399 de 400 partidas completaron su nivel en menos de 30 minutos de juego, así que no deja bloques inalcanzables en la práctica.
- **Botón de silencio y aviso entre niveles** — añadidos a petición del usuario tras probar el juego. La referencia no tiene ninguno de los dos: pasa de nivel sin pausa.
- **Un elemento de audio por sonido** — la referencia clona uno por golpe. Reutilizarlo permite que `destroy` los detenga; dos golpes muy seguidos reinician el sonido.

## Identified risks

- **Marca registrada:** «Arkanoid» es una marca. No afecta a una práctica local, pero conviene cambiar `title` antes de publicar la plataforma.
- **Licencia de los recursos:** la hoja solo pide crédito, pero la referencia no incluye la licencia de la imagen ni la de los sonidos. Conviene comprobarlas antes de publicar.
- **Peso en el ranking global:** el máximo es 2080 puntos, muy por debajo de Tetris o Asteroides. El juego contará poco en la suma global.
- **Autoplay:** si se abre la URL del juego directamente, el navegador puede bloquear el sonido hasta la primera interacción. El juego sigue sin él.
- **Catálogo compartido:** la fila es visible para todos en cuanto se inserta, aunque el código aún no esté desplegado.
- **Móvil sin teclado:** el juego se ve, pero no se puede jugar bien hasta la spec de controles táctiles.
