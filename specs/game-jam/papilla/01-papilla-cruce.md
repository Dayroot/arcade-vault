# 01 — Juego Papilla: cruce

**State:** Draft
**Depends on:** 06, 07, 08
**Date:** 2027-01-01

**Objective:** Crear un juego de cruzar carriles jugable en `/games/papilla/play`, integrado al reproductor, al catálogo y al ranking. Brava, una patata de neón, cruza de noche la carretera del mercado y el río de caldo hirviendo. En esta variante sube de abajo arriba 10 veces contra el reloj, cada vez con más velocidad. No hay juego de referencia.

## Scope

**Restricción de originalidad (pedida en el encargo, obligatoria al implementar):**

- El juego se inspira en el género de cruzar carriles, no copia Frogger. Solo se usa la mecánica genérica: avanzar por carriles, esquivar tráfico y subirse a plataformas flotantes.
- Son propios el `id`, el título, la protagonista, la ambientación, la paleta, la disposición de carriles, los niveles, la puntuación y los sonidos.
- El nombre «Frogger» no aparece en el título, el `id`, el `label` ni ningún texto de la interfaz. La protagonista no es una rana. No se reproducen el mapa, los sprites ni la música del original.

**Incluido:**

- Motor propio en TypeScript: saltos por casillas, tráfico, río con plataformas, 10 cruces de abajo arriba, 3 vidas y límite de tiempo.
- Todo dibujado con formas en el canvas, sin imágenes.
- Cuatro efectos de sonido sintetizados con Web Audio, sin archivos, y el botón SILENCIAR que ya tiene el reproductor.
- HUD dibujado solo en el canvas: puntos, cruce, vidas y barra de tiempo.
- Portada nueva `.cover-papilla`.
- Fila en el Supabase remoto, con lo que el juego aparece en catálogo, ficha, home y salón de la fama.
- Pruebas e2e del juego y actualización de las que dependen del tamaño del catálogo.

**Fuera de alcance:**

- Objetos que recoger, enemigos que persigan, plataformas que se hundan, mejoras y selector de nivel.
- Música de fondo y control de volumen.
- Controles táctiles o de gamepad.
- Cambios en `GameEngine`, `GamePlayer.tsx`, el esquema de Supabase o el cálculo del ranking.
- Cambios en `references/`.

## Data model

Una fila nueva en `public.games`. El esquema no cambia.

| Campo        | Valor                                                                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`         | `papilla`                                                                                                                                                                                                                                                                            |
| `title`      | `PAPILLA`                                                                                                                                                                                                                                                                            |
| `short`      | Cruza la carretera y el río de caldo sin acabar hecha puré.                                                                                                                                                                                                                          |
| `long`       | Salta con las flechas o con WASD. Esquiva el tráfico del mercado y viaja sobre los picatostes que flotan en el caldo. Cada fila nueva vale 5 puntos y cada cruce, 50 por su número más 1 por segundo sobrante. Completa 10 cruces, cada uno más rápido que el anterior, con 3 vidas. |
| `cat`        | `ARCADE`                                                                                                                                                                                                                                                                             |
| `cover`      | `cover-papilla`                                                                                                                                                                                                                                                                      |
| `color`      | `yellow`                                                                                                                                                                                                                                                                             |
| `playable`   | `true`                                                                                                                                                                                                                                                                               |
| `sort_order` | máximo actual más uno (13 si el catálogo no ha cambiado)                                                                                                                                                                                                                             |

Se aplica con la migración `add_papilla_game` y el mismo SQL se guarda en `supabase/migrations/<version>_add_papilla_game.sql`.

Contrato del motor, en `lib/games/papilla.ts`:

```ts
export type PapillaState = {
  score: number;
  lives: number;
  level: number; // cruce actual, de 1 a 10
  status: "playing" | "dead" | "gameover";
};

export function createPapilla(
  canvas: HTMLCanvasElement,
  callbacks: { onStateChange: (state: PapillaState) => void },
): {
  setPaused: (paused: boolean) => void;
  end: () => void;
  restart: () => void;
  setMuted: (muted: boolean) => void;
  destroy: () => void;
};
```

El contrato común de `lib/games/index.ts` ya admite todo esto. Solo se registra el motor en `ENGINES`, con `sound: true` y sin `levels`. El tiempo no va en el estado: cambiaría cada segundo y React no lo usa.

## Reglas del juego

**Controles**

| Tecla   | Acción             |
| ------- | ------------------ |
| ← ↑ → ↓ | Saltar una casilla |
| A W D S | Lo mismo           |

- Una pulsación es un salto. Mantener la tecla no repite.
- El salto surte efecto en el acto: la posición cambia a la casilla de destino y el dibujo se desliza hasta ella en 0,12 s. Una pulsación dentro de esos 0,12 s espera su turno; se guarda como mucho una.
- Un salto que saldría del tablero se ignora.

**Tablero:** canvas de 800×600. La franja superior de 72 px es el HUD. El tablero son 20 columnas × 13 filas de 40 px (800×520), con origen en (0, 72). Las posiciones horizontales de esta spec se miden desde el borde izquierdo del tablero: el centro de la columna `c` está en `40c + 20`. La fila 0 es la de arriba. Se cruza de abajo arriba y los carriles son horizontales.

| Filas | Zona                                 |
| ----- | ------------------------------------ |
| 12    | Mercado (segura, salida)             |
| 6–11  | Carretera de 6 carriles              |
| 5     | Isla (segura)                        |
| 1–4   | Río de caldo de 4 carriles           |
| 0     | Huerto (meta, llega a todo lo ancho) |

**Carriles:** cada uno repite sin fin un objeto de largo `L` cada `S` px. `x0` es el borde izquierdo de uno de ellos al empezar la partida. Son los valores del cruce 1, en el orden en que se cruzan.

| Fila | Objeto            | L   | S   | px/s | Sentido   | x0  |
| ---- | ----------------- | --- | --- | ---- | --------- | --- |
| 11   | Triciclo          | 40  | 200 | 60   | derecha   | 84  |
| 10   | Furgoneta         | 80  | 240 | 80   | izquierda | 82  |
| 9    | Triciclo          | 40  | 200 | 110  | derecha   | 157 |
| 8    | Cisterna de salsa | 120 | 300 | 70   | izquierda | 37  |
| 7    | Moto              | 40  | 260 | 160  | derecha   | 156 |
| 6    | Furgoneta         | 80  | 220 | 100  | izquierda | 116 |
| 4    | Picatoste         | 120 | 200 | 40   | derecha   | 14  |
| 3    | Picatoste         | 160 | 260 | 55   | izquierda | 70  |
| 2    | Picatoste         | 80  | 160 | 45   | derecha   | 2   |
| 1    | Picatoste         | 120 | 240 | 70   | izquierda | 20  |

Los vehículos miden 32 px de alto y los picatostes 36. La posición se acumula con `dt`: al cambiar la velocidad, nada salta de sitio.

**Partida**

- **Inicio:** Brava espera en la fila 12, columna 10. Carriles y reloj están quietos hasta la primera tecla de juego, que ya cuenta como salto. El canvas muestra `PULSA UNA FLECHA PARA EMPEZAR`.
- **Llegada:** el cruce se completa al pisar la fila 0, en cualquier columna. Brava vuelve en el acto a la fila 12, columna 10, se descarta la pulsación guardada y empieza el siguiente cruce con el reloj lleno. El canvas muestra `CRUCE N` durante 1 s sin parar el juego.
- **Atropello:** Brava pierde una vida si un vehículo de su fila toca la franja de 24 px centrada en ella. Solo cuenta su fila.
- **Río:** si su centro está sobre un picatoste, con 6 px de margen por cada extremo, se mueve con él. Si no, cae al caldo y pierde una vida. También la pierde si el picatoste saca su centro del tablero (menos de 0 o más de 800).
- **Saltos en el río:** arriba y abajo conserva su posición horizontal; a los lados se desplaza 40 px. Al volver a la isla se coloca en la columna que contiene su centro.
- **Tiempo:** 30 s en el cruce 1 y 1,5 s menos en cada uno, hasta 16,5 s en el 10. Al agotarse pierde una vida.
- **Perder una vida:** el canvas muestra un charco de puré y `¡PAPILLA!`, o `¡TIEMPO!`, durante 0,8 s, con `status: "dead"`. Los carriles siguen y las pulsaciones se ignoran. Brava vuelve a la fila 12, columna 10, con el reloj lleno.
- **Derrota:** perder la tercera vida lleva directamente a `gameover`.
- **Victoria:** completar el cruce 10. El canvas muestra `¡NO ERES PAPILLA!` y el puntaje, con `status: "gameover"`.

**Velocidad:** la de la tabla × `1 + 0,1 × (cruce − 1)`, hasta ×1,9 en el cruce 10. Se aplica igual al tráfico y a los picatostes.

**Puntos**

| Acción                            | Puntos |
| --------------------------------- | ------ |
| Fila nueva hacia la meta          | 5      |
| Completar el cruce N              | 50 × N |
| Segundo entero sobrante al llegar | 1      |

- Cada fila puntúa una vez por cruce. Retroceder o perder una vida no permite cobrarla de nuevo.
- Los puntos se suman al aterrizar, antes de comprobar el choque.
- Un cruce son 12 filas: 60 puntos.

| Partida                                          | Filas | Cruces | Tiempo       | Total         |
| ------------------------------------------------ | ----- | ------ | ------------ | ------------- |
| Buena: 7 cruces, unos 12 s sobrantes en cada uno | 420   | 1400   | 84           | 1904          |
| Tope teórico: 10 cruces                          | 600   | 2750   | menos de 233 | menos de 3583 |

El máximo de Arkanoid es 2080 y 40 frutas en Snake dan 1800: la escala es la misma.

**Por qué siempre hay paso**

- El hueco útil de un carril de la carretera dura `(S − L − 24) / velocidad`. El más corto es el de la fila 6: 1,16 s en el cruce 1 y 0,61 s en el 10. Un salto dura 0,12 s.
- En el río, el hueco sin picatoste pasa en 2,3 s como máximo.
- Los carriles vecinos del río van en sentidos opuestos, así que cambiar de carril compensa la deriva.
- El mercado y la isla son seguros y abarcan las 20 columnas. Brava siempre reaparece en zona segura.
- Una simulación de los 10 cruces, con 40 momentos de salida distintos en cada uno, encontró siempre un camino dentro del tiempo.

**Aspecto**

| Elemento               | Dibujo                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| Brava                  | Óvalo de 26×32 en `--yellow` con borde blanco, dos ojos, tres motas y un brote en `--green` |
| Triciclos y motos      | Siluetas geométricas en `--magenta`                                                         |
| Furgonetas y cisternas | Siluetas geométricas en `--cyan`, con faros en el sentido de la marcha                      |
| Carretera              | `#12121c` con líneas discontinuas                                                           |
| Río                    | Caldo `#3d1f00` con burbujas                                                                |
| Picatostes             | Rectángulos redondeados `#e8963a`                                                           |
| Huerto y mercado       | Franjas oscuras con detalles en `--green` y `--magenta`                                     |
| Texto                  | Blanco                                                                                      |

**HUD:** `SCORE` a la izquierda, `CRUCE N/10` al centro, vidas (patatas pequeñas) a la derecha y la barra de tiempo debajo. La barra pasa a `--magenta` cuando quedan 8 s.

**Sonido:** tonos de Web Audio, con volumen general 0,15.

| Evento           | Tono                                               |
| ---------------- | -------------------------------------------------- |
| Salto            | Onda cuadrada, 330 → 440 Hz, 0,05 s                |
| Cruce completado | Triangular: 392, 494 y 659 Hz, 0,1 s cada uno      |
| Perder una vida  | Diente de sierra, 220 → 55 Hz, 0,35 s              |
| Victoria         | Triangular: 392, 494, 587 y 784 Hz, 0,1 s cada uno |

El `AudioContext` se crea con la primera tecla de juego, cuando el navegador ya lo permite, y `destroy` lo cierra. `setMuted` pone la ganancia general a 0 y puede llegar antes de que exista el contexto.

## Implementation plan

1. Crear `lib/games/papilla.ts` según las reglas de «Motor» de `.claude/skills/add-game/SKILL.md` y registrarlo en `lib/games/index.ts` con `sound: true` y el `label` «Papilla: flechas o teclas W, A, S, D para saltar». Dejar los números como constantes al inicio. Orden: saltos y tráfico con derrota; río; cruces, puntos y tiempo; HUD y sonido.
2. Diseñar `.cover-papilla` en `app/globals.css` con `/frontend-design`: una patata amarilla con ojos en el centro, sobre la isla; debajo, asfalto con líneas y dos vehículos, magenta y cian; encima, caldo naranja oscuro con tres picatostes. Las franjas son horizontales.
3. Pruebas:
   - `player.spec.ts`: añadir `papilla` a la lista.
   - `papilla.spec.ts`, atropello: pulsar ↑ y esperar 5 s, tres veces. En la fila 11 pasa un triciclo cada 3,33 s como mucho, más 0,8 s de pausa. El modal se abre solo con `5`: la fila no se cobra de nuevo.
   - `papilla.spec.ts`, primer cruce: `page.clock.install()` antes de abrir la página, `page.clock.pauseAt()` con el canvas visible, y 12 pulsaciones de ↑ con `page.clock.runFor(520)` entre cada dos. Los valores `x0` dejan libre ese recorrido. La llegada ocurre a los 5,72 s. Después, `page.clock.resume()` y FIN: el modal muestra `134` (60 + 50 + 24).
   - `home.spec.ts` (stat: 5) y `leaderboard.spec.ts` (5 filas, 5 jugables, pestaña `PAPILLA` al final).
4. Con `npx tsc --noEmit` y `npm run lint` sin errores, insertar la fila en Supabase y guardar la migración.
5. Ejecutar `npm run build`, `npm run lint` y `npm run test:e2e`, regenerar la captura del home y jugar una partida manual sin guardar la puntuación.

## Acceptance criteria

- [ ] Ni el `id`, ni el título, ni el `label`, ni los textos contienen «Frogger»; la protagonista es una patata y no hay imágenes, mapas ni sonidos de otro juego.
- [ ] `/games` muestra 5 juegos; `PAPILLA` aparece con el filtro `ARCADE`, con su portada propia, y abre su ficha.
- [ ] El salón de la fama tiene la pestaña `PAPILLA`.
- [ ] Carriles y reloj esperan quietos hasta la primera tecla.
- [ ] Brava salta con las flechas y con WASD, una casilla por pulsación, y la página no hace scroll.
- [ ] Mantener una tecla no repite el salto, y una pulsación durante un salto se aplica al terminarlo.
- [ ] Un salto fuera del tablero se ignora.
- [ ] El cruce va de abajo arriba: mercado, 6 carriles de carretera, isla segura, 4 carriles de río y huerto.
- [ ] Los 10 carriles tienen el objeto, el tamaño, la separación, la velocidad y el sentido de la tabla.
- [ ] Tocar un vehículo, caer al caldo, salir del tablero sobre un picatoste o agotar el tiempo cuesta una vida.
- [ ] Sobre un picatoste, Brava se mueve con él; al volver a la isla queda centrada en una columna.
- [ ] Tras perder una vida reaparece en la fila 12, columna 10, con el reloj lleno y los mismos puntos.
- [ ] Cada fila nueva suma 5 una sola vez por cruce; completar el cruce N suma 50 × N más los segundos enteros sobrantes.
- [ ] Cada vida perdida muestra el puré y su aviso durante 0,8 s, y las pulsaciones no cuentan mientras tanto.
- [ ] Al llegar aparece `CRUCE N` y Brava vuelve a la salida; cada cruce tiene 1,5 s menos que el anterior y suma un 10 % de la velocidad de la tabla al tráfico y a los picatostes.
- [ ] La barra de tiempo pasa a `--magenta` cuando quedan 8 s.
- [ ] Completar el cruce 10 muestra `¡NO ERES PAPILLA!` y abre el modal.
- [ ] FIN, o perder las 3 vidas, muestra `GAME OVER` en el canvas y abre el modal con la puntuación real.
- [ ] Puntos, cruce, vidas y tiempo aparecen una sola vez, dentro del canvas.
- [ ] Suenan el salto, la llegada, la pérdida de vida y la victoria. SILENCIAR los corta y ACTIVAR SONIDO los devuelve.
- [ ] PAUSA congela carriles y reloj, ignora los saltos y REANUDAR continúa sin cambios bruscos.
- [ ] Guardar envía `{ game_id: "papilla", player, score }` a Supabase (insert interceptado en las pruebas).
- [ ] Escribir las iniciales con W, A, S o D funciona y no afecta al juego.
- [ ] «JUGAR DE NUEVO» empieza en el cruce 1 con 0 puntos, 3 vidas y los carriles en su posición inicial.
- [ ] Al salir y volver hay un solo bucle de juego, no suena nada de la partida anterior y no queda el modal.
- [ ] En 390 px de ancho no hay scroll horizontal.
- [ ] Asteroides, Tetris, Arkanoid y Snake se comportan igual que antes.
- [ ] La migración local y la remota tienen la misma versión.
- [ ] `npm run build`, `npm run lint` y `npm run test:e2e` terminan sin errores.

## Decisions taken and discarded

- **Juego original, sin copiar Frogger** — restricción del encargo.
- **Diferencia con las otras variantes** — aquí se cruza una pantalla fija contra el reloj y cuenta llegar. En `02-papilla-huida` el terreno no acaba, la cámara empuja y hay una sola vida. En `03-papilla-rescate` se recogen patatitas que forman una fila y cuenta cuántas se entregan juntas.
- **Una sola variante** — las tres comparten `games.id = papilla`, así que solo se puede implementar una.
- **Interpretación del tema** — propuesta del agente: «papilla» se toma al pie de la letra. La protagonista es una patata, y tanto el tráfico como el caldo la convierten en puré.
- **Cruce de abajo arriba con carriles horizontales** — decisión del usuario. Descarta la propuesta inicial, de izquierda a derecha con carriles verticales.
- **Primero la carretera, después una isla segura y al final el río** — decisión del usuario. Descarta las calles y canales alternados. El reparto de 6 y 4 carriles, sus objetos y sus números son propios.
- **Más velocidad en cada cruce** — decisión del usuario. El aumento pasa del 7 % al 10 % por cruce, para el tráfico y los picatostes.
- **Orilla de llegada abierta** — la meta es toda la fila 0, sin casillas que rellenar como en el clásico. Al llegar se vuelve a la salida: con ida y vuelta, los cruces pares empezarían por el río.
- **10 cruces y victoria** — propuesta del agente, frente a un juego infinito. Da un final claro y un tope comparable al de Arkanoid.
- **Posiciones iniciales fijas** — propuesta del agente. Permiten una prueba del cruce completo sin azar; `x0` se calculó para un salto cada 0,52 s desde la columna 10.
- **Sonidos sintetizados** — propuesta del agente. Son propios, no pesan y no tienen licencia que comprobar.
- **Portada nueva** — propuesta del agente. `cover-rana` existe, pero muestra un punto verde sobre agua y pertenece a la maqueta `RANARIA`.
- **Sustituye a `RANARIA`** — propuesta del agente. Esa sugerencia pendiente de `references/game-suggestions-to-do.md` usa la misma mecánica; no conviene hacer las dos.

## Identified risks

- **Parecido con el clásico:** es la variante más cercana al original, y más aún con el cruce de abajo arriba. La restricción del alcance y su criterio de aceptación son la barrera; conviene repasarlos antes de publicar.
- **Partida memorizable:** los carriles siempre empiezan igual y tocar ↑ al ritmo justo supera el primer cruce. Desde el segundo depende de cuándo llegó el jugador. Si resulta fácil, basta con sortear las posiciones a partir del cruce 2.
- **Dificultad sin probar:** los huecos están calculados y simulados, no jugados. Los números van como constantes para ajustarlos tras la primera partida; si cambia un carril, hay que revisar `x0` y la prueba del cruce.
- **Prueba sensible al ritmo:** el margen menor es de 32 px, unos 0,3 s. Aun así usa el reloj pausado de Playwright y no esperas reales.
- **Catálogo compartido:** la fila es visible para todos en cuanto se inserta, aunque el código aún no esté desplegado.
- **Móvil sin teclado:** el juego se ve, pero no se puede jugar hasta la spec de controles táctiles.
