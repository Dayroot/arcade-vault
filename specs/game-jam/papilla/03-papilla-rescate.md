# 03 — Juego Papilla: rescate

**State:** Draft
**Depends on:** 06, 07, 08
**Date:** 2027-01-01

**Objective:** Crear un juego de cruzar carriles jugable en `/games/papilla/play`, integrado al reproductor, al catálogo y al ranking. Brava, una patata de neón, cruza de noche las calles del mercado y los canales de caldo hirviendo. En esta variante recoge patatitas perdidas, que la siguen en fila, y las lleva al huerto: cuantas más entregue juntas, más valen, pero más difícil es proteger la cola. No hay juego de referencia.

## Scope

**Restricción de originalidad (pedida en el encargo, obligatoria al implementar):**

- El juego se inspira en el género de cruzar carriles, no copia Frogger. Solo se usa la mecánica genérica: avanzar por carriles, esquivar tráfico y subirse a plataformas flotantes.
- Son propios el `id`, el título, la protagonista, la ambientación, la paleta, la disposición de carriles, los niveles, la puntuación y los sonidos.
- El nombre «Frogger» no aparece en el título, el `id`, el `label` ni ningún texto de la interfaz. La protagonista no es una rana. No se reproducen el mapa, los sprites ni la música del original.

**Incluido:**

- Motor propio en TypeScript: saltos por casillas, tráfico, canales con plataformas, patatitas que siguen en fila, 5 niveles, 3 vidas y límite de tiempo.
- Todo dibujado con formas en el canvas, sin imágenes.
- Seis efectos de sonido sintetizados con Web Audio, sin archivos, y el botón SILENCIAR que ya tiene el reproductor.
- HUD dibujado solo en el canvas: puntos, nivel, valor de la fila, vidas y barra de tiempo.
- Portada nueva `.cover-papilla`.
- Fila en el Supabase remoto, con lo que el juego aparece en catálogo, ficha, home y salón de la fama.
- Pruebas e2e del juego y actualización de las que dependen del tamaño del catálogo.

**Fuera de alcance:**

- Patatitas con poderes o de distinto valor, soltar la fila a voluntad, enemigos que persigan, plataformas que se hundan y selector de nivel.
- Música de fondo y control de volumen.
- Controles táctiles o de gamepad.
- Cambios en `GameEngine`, `GamePlayer.tsx`, el esquema de Supabase o el cálculo del ranking.
- Cambios en `references/`.

## Data model

Una fila nueva en `public.games`. El esquema no cambia.

| Campo        | Valor                                                                                                                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | `papilla`                                                                                                                                                                                                                                                                                                                         |
| `title`      | `PAPILLA`                                                                                                                                                                                                                                                                                                                         |
| `short`      | Rescata patatitas entre el tráfico y el caldo hirviendo.                                                                                                                                                                                                                                                                          |
| `long`       | Salta con las flechas o con WASD. Recoge a las patatitas, que te siguen en fila, y llévalas al huerto entre el tráfico y los picatostes que flotan en el caldo. Juntas valen más: la primera da 10 puntos por tu nivel, la segunda 20, la tercera 30… Si algo golpea la fila, pierdes desde ahí hacia atrás. 5 niveles y 3 vidas. |
| `cat`        | `ARCADE`                                                                                                                                                                                                                                                                                                                          |
| `cover`      | `cover-papilla`                                                                                                                                                                                                                                                                                                                   |
| `color`      | `yellow`                                                                                                                                                                                                                                                                                                                          |
| `playable`   | `true`                                                                                                                                                                                                                                                                                                                            |
| `sort_order` | máximo actual más uno (13 si el catálogo no ha cambiado)                                                                                                                                                                                                                                                                          |

Se aplica con la migración `add_papilla_game` y el mismo SQL se guarda en `supabase/migrations/<version>_add_papilla_game.sql`.

Contrato del motor, en `lib/games/papilla.ts`:

```ts
export type PapillaState = {
  score: number;
  lives: number;
  level: number;
  followers: number; // patatitas en la fila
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

**Tablero:** canvas de 800×600. La franja superior de 72 px es el HUD. El tablero son 20 columnas × 13 filas de 40 px (800×520), con origen en (0, 72). Las alturas de esta spec se miden desde el borde superior del tablero: el centro de la fila `f` está en `40f + 20`. Se cruza en horizontal y los carriles son verticales.

| Columnas | Zona                              |
| -------- | --------------------------------- |
| 0–2      | Huerto (segura, punto de entrega) |
| 3–4      | Calle                             |
| 5        | Isla (segura)                     |
| 6–7      | Canal                             |
| 8        | Isla (segura)                     |
| 9–10     | Calle                             |
| 11       | Isla (segura)                     |
| 12–13    | Canal                             |
| 14       | Isla (segura)                     |
| 15–16    | Calle                             |
| 17–19    | Mercado (segura)                  |

**Carriles:** cada uno repite sin fin un objeto de largo `L` cada `S` px. `y0` es el borde superior de uno de ellos al empezar la partida. Son los valores del nivel 1.

| Col. | Objeto            | L   | S   | px/s | Sentido | y0  |
| ---- | ----------------- | --- | --- | ---- | ------- | --- |
| 3    | Triciclo          | 40  | 240 | 60   | abajo   | 105 |
| 4    | Furgoneta         | 80  | 280 | 80   | arriba  | 140 |
| 6    | Picatoste         | 160 | 240 | 40   | abajo   | 0   |
| 7    | Picatoste         | 160 | 260 | 55   | arriba  | 60  |
| 9    | Cisterna de salsa | 120 | 320 | 70   | arriba  | 0   |
| 10   | Triciclo rápido   | 40  | 280 | 110  | abajo   | 80  |
| 12   | Picatoste         | 120 | 200 | 50   | arriba  | 40  |
| 13   | Picatoste         | 120 | 220 | 45   | abajo   | 0   |
| 15   | Moto              | 40  | 300 | 130  | abajo   | 100 |
| 16   | Furgoneta         | 80  | 300 | 90   | arriba  | 0   |

Los vehículos miden 32 px de ancho y los picatostes 36. La posición se acumula con `dt`: al cambiar la velocidad, nada salta de sitio.

**Patatitas:** 6 por nivel, cada una quieta en su casilla de origen.

| Columna | Fila en niveles impares | Fila en niveles pares |
| ------- | ----------------------- | --------------------- |
| 5       | 6                       | 6                     |
| 8       | 3                       | 9                     |
| 11      | 9                       | 3                     |
| 14      | 3                       | 9                     |
| 17      | 4                       | 4                     |
| 17      | 8                       | 8                     |

**La fila**

- **Recoger:** al saltar a la casilla de una patatita, se une al final de la fila. Comparte casilla con la última, o con Brava si es la primera, hasta el salto siguiente.
- **Seguir:** con cada salto de Brava, cada patatita pasa al lugar que ocupaba en ese momento la de delante, y la primera, al que ocupaba Brava. Entre saltos no avanzan: esperan en su casilla o viajan con el picatoste en el que están.
- **Perder la cola:** si a una patatita la toca un vehículo, se queda sin picatoste o sale del tablero, ella y todas las de detrás vuelven a su casilla de origen. Las de delante siguen en la fila. No cuesta una vida y se pueden recoger otra vez.
- **Entregar:** cuando Brava llega a la columna 2 desde la 3, se entrega la fila entera a la vez, aunque la cola siga en la calle.

**Partida**

- **Inicio:** Brava espera en la columna 2, fila 6. Carriles y reloj están quietos hasta la primera tecla de juego, que ya cuenta como salto. El canvas muestra `PULSA UNA FLECHA PARA EMPEZAR`.
- **Atropello:** un vehículo de la misma columna golpea a Brava o a una patatita si toca la franja de 24 px centrada en ella.
- **Canal:** si el centro de Brava está sobre un picatoste, con 6 px de margen por cada extremo, se mueve con él. Si no, cae al caldo. También cae si el picatoste saca su centro del tablero (menos de 0 o más de 520). Para las patatitas vale lo mismo.
- **Saltos en el canal:** a los lados conserva su altura; arriba y abajo se desplaza 40 px. Al salir a una calle, isla u orilla se coloca en la fila que contiene su centro.
- **Tiempo:** 120 s por nivel. Al agotarse cuesta una vida y el reloj vuelve a 120 s.
- **Perder una vida:** ocurre si a Brava la atropellan, si cae o si se agota el tiempo. El canvas muestra un charco de puré y `¡PAPILLA!`, o `¡TIEMPO!`, durante 0,8 s, con `status: "dead"`. Los carriles siguen, el reloj no corre y las pulsaciones se ignoran. La fila entera vuelve a su origen y Brava reaparece en la columna 2, fila 6. Las patatitas ya entregadas no se pierden.
- **Nivel:** al entregar las 6 patatitas empieza el siguiente sin mover a Brava, con 6 patatitas nuevas y el reloj a 120 s. El canvas muestra `NIVEL N` durante 1 s sin parar el juego.
- **Derrota:** perder la tercera vida lleva directamente a `gameover`.
- **Victoria:** completar el nivel 5. El canvas muestra `¡NADIE ACABÓ EN PAPILLA!` y el puntaje, con `status: "gameover"`.

**Velocidad:** la de la tabla × `1 + 0,1 × (nivel − 1)`, hasta ×1,4 en el nivel 5.

**Puntos:** solo puntúa la entrega. Una fila de `n` patatitas da `10 × nivel × n(n + 1) / 2`.

| Fila                 | 1   | 2   | 3   | 4   | 5   | 6   |
| -------------------- | --- | --- | --- | --- | --- | --- |
| Puntos en el nivel 1 | 10  | 30  | 60  | 100 | 150 | 210 |

| Partida de 5 niveles          | Por nivel   | Total |
| ----------------------------- | ----------- | ----- |
| De una en una                 | 60 × nivel  | 900   |
| En filas de 3 (partida buena) | 120 × nivel | 1800  |
| Las 6 juntas (máximo)         | 210 × nivel | 3150  |

El máximo de Arkanoid es 2080 y 40 frutas en Snake dan 1800: la escala es la misma.

**Por qué siempre hay paso**

- El hueco útil de una calle dura `(S − L − 24) / velocidad`. El más corto es el de la columna 15: 1,82 s en el nivel 1 y 1,30 s en el 5. Una fila de 6 pasa por una casilla en 7 saltos: 1,17 s a 6 saltos por segundo.
- Las calles tienen solo 2 carriles y entre tramos hay una isla de 13 filas. Saltar arriba o abajo por ella recoge la fila entera en zona segura antes del siguiente cruce.
- En el canal, el hueco sin picatoste pasa en 2,3 s como máximo, y los dos carriles van en sentidos opuestos.
- Los periodos de dos carriles vecinos son distintos, así que los huecos acaban coincidiendo.
- Brava siempre reaparece en zona segura y todas las patatitas esperan en islas o en el mercado.

**Aspecto**

| Elemento               | Dibujo                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| Brava                  | Óvalo de 26×32 en `--yellow` con borde blanco, dos ojos, tres motas y un brote en `--green` |
| Patatitas              | Óvalos de 16×20 en `--yellow` más claro, con dos ojos; las que esperan dan saltitos         |
| Triciclos y motos      | Siluetas geométricas en `--magenta`                                                         |
| Furgonetas y cisternas | Siluetas geométricas en `--cyan`, con faros en el sentido de la marcha                      |
| Calle                  | `#12121c` con líneas discontinuas                                                           |
| Canal                  | Caldo `#3d1f00` con burbujas                                                                |
| Picatostes             | Rectángulos redondeados `#e8963a`                                                           |
| Huerto                 | Franja oscura con surcos en `--green`                                                       |
| Mercado                | Franja oscura con toldos en `--magenta`                                                     |
| Texto                  | Blanco                                                                                      |

**HUD:** `SCORE` a la izquierda, `NIVEL N/5` y `FILA n · +puntos` al centro, vidas (patatas pequeñas) a la derecha y la barra de tiempo debajo. `+puntos` es lo que daría entregar la fila en ese momento. La barra pasa a `--magenta` cuando quedan 15 s.

**Sonido:** tonos de Web Audio, con volumen general 0,15.

| Evento          | Tono                                               |
| --------------- | -------------------------------------------------- |
| Salto           | Onda cuadrada, 330 → 440 Hz, 0,05 s                |
| Recoger         | Triangular: 523 y 659 Hz, 0,06 s cada uno          |
| Perder cola     | Cuadrada, 300 → 150 Hz, 0,15 s                     |
| Entregar        | Triangular: 392, 494 y 659 Hz, 0,1 s cada uno      |
| Perder una vida | Diente de sierra, 220 → 55 Hz, 0,35 s              |
| Victoria        | Triangular: 392, 494, 587 y 784 Hz, 0,1 s cada uno |

El `AudioContext` se crea con la primera tecla de juego, cuando el navegador ya lo permite, y `destroy` lo cierra. `setMuted` pone la ganancia general a 0 y puede llegar antes de que exista el contexto.

## Implementation plan

1. Crear `lib/games/papilla.ts` según las reglas de «Motor» de `.claude/skills/add-game/SKILL.md` y registrarlo en `lib/games/index.ts` con `sound: true` y el `label` «Papilla: flechas o teclas W, A, S, D para saltar». Dejar los números como constantes al inicio. Orden: saltos y tráfico con derrota; canales; patatitas y fila; entrega, niveles y tiempo; HUD y sonido. Brava y las patatitas usan la misma función para decidir si su posición es segura.
2. Diseñar `.cover-papilla` en `app/globals.css` con `/frontend-design`: una patata amarilla con ojos seguida de tres patatitas en fila; detrás, asfalto con líneas y un vehículo cian a un lado, y caldo naranja oscuro con dos picatostes al otro. Las franjas son verticales.
3. Pruebas:
   - `player.spec.ts`: añadir `papilla` a la lista.
   - `papilla.spec.ts`, rescate: pulsar → tres veces, con 500 ms entre cada dos; esperar 3000 ms en la isla de la columna 5; pulsar ← tres veces, con 200 ms entre cada dos; y FIN. El modal muestra `10`. Con los valores `y0`, la columna 4 está libre de 3,15 a 5,35 s y la 3, de 2,78 a 5,71 s; el regreso ocurre entre 4,0 y 4,4 s.
   - `papilla.spec.ts`, atropello: pulsar → y esperar 5,5 s, tres veces. En la columna 3 pasa un triciclo cada 4 s como mucho, más 0,8 s de pausa. El modal se abre solo con `0`.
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
- [ ] Los 10 carriles tienen el objeto, el tamaño, la separación, la velocidad y el sentido de la tabla.
- [ ] Cada nivel tiene 6 patatitas en las casillas de la tabla.
- [ ] Saltar a la casilla de una patatita la une a la fila, y la fila repite el camino de Brava casilla a casilla.
- [ ] En el canal, Brava y cada patatita se mueven con su picatoste; al volver a tierra quedan centradas en una fila.
- [ ] Si algo golpea a una patatita, o cae, ella y las de detrás vuelven a su origen; las de delante siguen y no se pierde una vida.
- [ ] Llegar a la columna 2 entrega la fila y suma 10 × nivel × n(n + 1) / 2.
- [ ] Un atropello o una caída de Brava, o agotar los 120 s, cuesta una vida y devuelve la fila a su origen; lo entregado se conserva.
- [ ] Cada vida perdida muestra el puré y su aviso durante 0,8 s, y las pulsaciones no cuentan mientras tanto.
- [ ] Entregar las 6 muestra `NIVEL N` y abre el nivel siguiente, con el reloj lleno y los carriles un 10 % más rápidos que en la tabla por cada nivel superado.
- [ ] La barra de tiempo pasa a `--magenta` cuando quedan 15 s.
- [ ] Completar el nivel 5 muestra `¡NADIE ACABÓ EN PAPILLA!` y abre el modal.
- [ ] FIN, o perder las 3 vidas, muestra `GAME OVER` en el canvas y abre el modal con la puntuación real, sin contar la fila pendiente.
- [ ] Puntos, nivel, fila, vidas y tiempo aparecen una sola vez, dentro del canvas, y `+puntos` coincide con lo que suma la entrega.
- [ ] Suenan el salto, la recogida, la pérdida de cola, la entrega, la pérdida de vida y la victoria. SILENCIAR los corta y ACTIVAR SONIDO los devuelve.
- [ ] PAUSA congela carriles y reloj, ignora los saltos y REANUDAR continúa sin cambios bruscos.
- [ ] Guardar envía `{ game_id: "papilla", player, score }` a Supabase (insert interceptado en las pruebas).
- [ ] Escribir las iniciales con W, A, S o D funciona y no afecta al juego.
- [ ] «JUGAR DE NUEVO» empieza en el nivel 1 con 0 puntos, 3 vidas, sin fila y los carriles en su posición inicial.
- [ ] Al salir y volver hay un solo bucle de juego, no suena nada de la partida anterior y no queda el modal.
- [ ] En 390 px de ancho no hay scroll horizontal.
- [ ] Asteroides, Tetris, Arkanoid y Snake se comportan igual que antes.
- [ ] La migración local y la remota tienen la misma versión.
- [ ] `npm run build`, `npm run lint` y `npm run test:e2e` terminan sin errores.

## Decisions taken and discarded

- **Juego original, sin copiar Frogger** — restricción del encargo.
- **Diferencia con las otras variantes** — aquí cruzar no puntúa: cuenta cuántas patatitas se entregan juntas, y el jugador decide cuándo volver. En `01-papilla-cruce` se cruza una pantalla fija 10 veces contra el reloj. En `02-papilla-huida` el terreno no acaba, la cámara empuja y hay una sola vida.
- **Una sola variante** — las tres comparten `games.id = papilla`, así que solo se puede implementar una.
- **Interpretación del tema** — propuesta del agente: «papilla» se toma al pie de la letra. La protagonista es una patata, y tanto el tráfico como el caldo la convierten en puré.
- **Cruce de izquierda a derecha con carriles verticales** — propuesta del agente. Aprovecha el ancho del canvas y separa el mapa del clásico, que se recorre de abajo arriba.
- **Tramos de 2 carriles** — propuesta del agente, frente a tramos de 3 o 4. Con una fila detrás, un cruce largo sin isla sería casi siempre una pérdida.
- **Valor creciente por posición en la fila** — propuesta del agente. Con un valor fijo lo mejor sería ir siempre de una en una, sin riesgo.
- **Perder la cola no cuesta una vida** — propuesta del agente. El castigo es el viaje de vuelta; con una vida por patatita nadie haría filas largas.
- **La entrega cuenta al llegar Brava** — propuesta del agente, frente a esperar a que entre toda la cola. Evita perder patatitas con la meta ya pisada.
- **5 niveles y victoria** — propuesta del agente. Da un final claro y un tope comparable al de Arkanoid.
- **Posiciones iniciales fijas** — propuesta del agente. Permiten probar un rescate completo sin azar.
- **Sonidos sintetizados** — propuesta del agente. Son propios, no pesan y no tienen licencia que comprobar.
- **Portada nueva** — propuesta del agente. `cover-rana` existe, pero muestra un punto verde sobre agua y pertenece a la maqueta `RANARIA`.
- **Sustituye a `RANARIA`** — propuesta del agente. Esa sugerencia pendiente de `references/game-suggestions-to-do.md` usa la misma mecánica; no conviene hacer las dos.

## Identified risks

- **Es la variante con más lógica:** cada patatita tiene su posición, viaja en su picatoste y puede cortar la fila. Usar la misma comprobación que para Brava evita reglas duplicadas.
- **Perder la cola puede parecer injusto:** mientras se mira a Brava, el golpe ocurre detrás. El sonido propio, el valor de la fila en el HUD y las islas donde recogerla lo hacen visible y evitable.
- **La cola recuerda a Snake:** las patatitas siguen el camino, pero no bloquean el paso ni crecen sin límite, y chocar con ellas no cuenta.
- **Dificultad sin probar:** los 120 s y los huecos están calculados, no jugados. Van como constantes para ajustarlos tras la primera partida; si cambian las columnas 3 o 4, hay que revisar la prueba del rescate.
- **Empates arriba:** el máximo es 3150 y varios jugadores pueden alcanzarlo. Exige entregar las 6 juntas en los 5 niveles, así que se espera que sea raro.
- **Catálogo compartido:** la fila es visible para todos en cuanto se inserta, aunque el código aún no esté desplegado.
- **Móvil sin teclado:** el juego se ve, pero no se puede jugar hasta la spec de controles táctiles.
