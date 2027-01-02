# 02 — Juego Papilla: huida

**State:** Draft
**Depends on:** 06, 07, 08
**Date:** 2027-01-01

**Objective:** Crear un juego de cruzar carriles jugable en `/games/papilla/play`, integrado al reproductor, al catálogo y al ranking. Brava, una patata de neón, huye de noche por las calles del mercado y los canales de caldo hirviendo. En esta variante el terreno no acaba y un pasapurés gigante la persigue: pararse es perder. No hay juego de referencia.

## Scope

**Restricción de originalidad (pedida en el encargo, obligatoria al implementar):**

- El juego se inspira en el género de cruzar carriles, no copia Frogger. Solo se usa la mecánica genérica: avanzar por carriles, esquivar tráfico y subirse a plataformas flotantes.
- Son propios el `id`, el título, la protagonista, la ambientación, la paleta, la disposición de carriles, los niveles, la puntuación y los sonidos.
- El nombre «Frogger» no aparece en el título, el `id`, el `label` ni ningún texto de la interfaz. La protagonista no es una rana. No se reproducen el mapa, los sprites ni la música del original.
- Tampoco se imita la estética de otros juegos de cruce infinito, como Crossy Road: nada de vóxeles, vista isométrica, gallinas ni águilas.

**Incluido:**

- Motor propio en TypeScript: saltos por casillas, tráfico, canales con plataformas, terreno generado sin fin, cámara que avanza sola y perseguidor.
- Todo dibujado con formas en el canvas, sin imágenes.
- Tres efectos de sonido sintetizados con Web Audio, sin archivos, y el botón SILENCIAR que ya tiene el reproductor.
- HUD dibujado solo en el canvas: puntos, nivel y distancia.
- Portada nueva `.cover-papilla`.
- Fila en el Supabase remoto, con lo que el juego aparece en catálogo, ficha, home y salón de la fama.
- Pruebas e2e del juego y actualización de las que dependen del tamaño del catálogo.

**Fuera de alcance:**

- Vidas extra, monedas, personajes desbloqueables, mejoras, obstáculos fijos y selector de nivel.
- Música de fondo y control de volumen.
- Controles táctiles o de gamepad.
- Cambios en `GameEngine`, `GamePlayer.tsx`, el esquema de Supabase o el cálculo del ranking.
- Cambios en `references/`.

## Data model

Una fila nueva en `public.games`. El esquema no cambia.

| Campo        | Valor                                                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | `papilla`                                                                                                                                                                                                                                                                  |
| `title`      | `PAPILLA`                                                                                                                                                                                                                                                                  |
| `short`      | Huye del pasapurés entre tráfico y canales de caldo.                                                                                                                                                                                                                       |
| `long`       | Salta con las flechas o con WASD. Esquiva el tráfico, viaja sobre los picatostes que flotan en el caldo y no dejes que te alcance el pasapurés. Cada columna nueva vale 5 puntos por tu nivel. Cada 25 columnas subes de nivel y todo va más rápido. Tienes una sola vida. |
| `cat`        | `ARCADE`                                                                                                                                                                                                                                                                   |
| `cover`      | `cover-papilla`                                                                                                                                                                                                                                                            |
| `color`      | `yellow`                                                                                                                                                                                                                                                                   |
| `playable`   | `true`                                                                                                                                                                                                                                                                     |
| `sort_order` | máximo actual más uno (13 si el catálogo no ha cambiado)                                                                                                                                                                                                                   |

Se aplica con la migración `add_papilla_game` y el mismo SQL se guarda en `supabase/migrations/<version>_add_papilla_game.sql`.

Contrato del motor, en `lib/games/papilla.ts`:

```ts
export type PapillaState = {
  score: number;
  level: number;
  distance: number; // columnas avanzadas
  status: "playing" | "gameover";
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

El contrato común de `lib/games/index.ts` ya admite todo esto. Solo se registra el motor en `ENGINES`, con `sound: true` y sin `levels`.

## Reglas del juego

**Controles**

| Tecla   | Acción             |
| ------- | ------------------ |
| ← ↑ → ↓ | Saltar una casilla |
| A W D S | Lo mismo           |

- Una pulsación es un salto. Mantener la tecla no repite.
- El salto surte efecto en el acto: la posición cambia a la casilla de destino y el dibujo se desliza hasta ella en 0,12 s. Una pulsación dentro de esos 0,12 s espera su turno; se guarda como mucho una.
- Un salto por encima o por debajo del tablero, o a la izquierda de la columna 0, se ignora.

**Tablero:** canvas de 800×600. La franja superior de 72 px es el HUD. Debajo se ven 20 columnas × 13 filas de 40 px (800×520). Las alturas de esta spec se miden desde el borde superior del tablero: el centro de la fila `f` está en `40f + 20`. El mundo crece hacia la derecha y los carriles son verticales.

**Comienzo fijo**

| Columnas       | Zona                |
| -------------- | ------------------- |
| 0–4            | Mercado (segura)    |
| 5–7            | Calle de 3 carriles |
| 8              | Isla (segura)       |
| 9–11           | Canal de 3 carriles |
| 12             | Isla (segura)       |
| 13 en adelante | Tramos generados    |

**Tipos de carril:** cada carril repite sin fin un objeto de largo `L` cada `S` px. Son los valores del nivel 1.

| Tipo | Objeto            | L   | S   | px/s |
| ---- | ----------------- | --- | --- | ---- |
| C1   | Triciclo          | 40  | 200 | 60   |
| C2   | Furgoneta         | 80  | 240 | 80   |
| C3   | Triciclo rápido   | 40  | 180 | 110  |
| C4   | Cisterna de salsa | 120 | 300 | 70   |
| C5   | Moto              | 40  | 260 | 160  |
| A1   | Picatoste         | 120 | 200 | 40   |
| A2   | Picatoste         | 160 | 260 | 55   |
| A3   | Picatoste         | 120 | 220 | 50   |

Los vehículos miden 32 px de ancho y los picatostes 36.

**Carriles del comienzo:** `y0` es el borde superior de uno de sus objetos al empezar la partida.

| Columna | Tipo | Sentido | y0  |
| ------- | ---- | ------- | --- |
| 5       | C1   | abajo   | 125 |
| 6       | C2   | arriba  | 160 |
| 7       | C3   | abajo   | 12  |
| 9       | A1   | abajo   | 120 |
| 10      | A2   | arriba  | 78  |
| 11      | A3   | abajo   | 42  |

**Tramos generados**

- Cada tramo son varios carriles del mismo grupo y una isla de una columna al final. Calles y canales se alternan; el primero, en la columna 13, es una calle.
- Un tramo tiene 2 o 3 carriles, al azar. Si empieza en una columna de nivel 3 o más, 2, 3 o 4.
- El tipo se elige al azar entre los del grupo, sin repetir el del carril anterior. El sentido del primer carril es al azar y los demás lo alternan. El desfase es al azar entre 0 y `S`.
- La velocidad del carril se fija al crearlo: la de la tabla × `min(1,6; 1 + 0,06 × (nivel de la columna − 1))`.
- Se genera terreno hasta 880 px a la derecha del borde izquierdo de la cámara y se borra lo que queda detrás de él.

**Partida**

- **Inicio:** Brava espera en la columna 4, fila 6. Carriles y cámara están quietos hasta la primera tecla de juego, que ya cuenta como salto. El canvas muestra `PULSA UNA FLECHA PARA EMPEZAR`.
- **Cámara:** empieza en `x = 0` y avanza sola a `min(80, 24 + 8 × (nivel − 1))` px/s. Nunca retrocede. Si Brava queda a más de 420 px del borde izquierdo, la cámara suma 400 px/s hasta volver a 420: siempre se ven al menos 9 columnas por delante.
- **Pasapurés:** ocupa los 40 px de la izquierda de la pantalla, en toda la altura, y se mueve con la cámara. Alcanza a Brava cuando el centro de ella está a 52 px o menos del borde izquierdo.
- **Atropello:** la partida termina si un vehículo de su columna toca la franja de 24 px centrada en Brava. Solo cuenta su columna.
- **Canal:** si su centro está sobre un picatoste, con 6 px de margen por cada extremo, se mueve con él. Si no, cae al caldo y la partida termina. También termina si el picatoste saca su centro del tablero (menos de 0 o más de 520).
- **Saltos en el canal:** a los lados conserva su altura; arriba y abajo se desplaza 40 px. Al salir a una calle o isla se coloca en la fila que contiene su centro.
- **Final:** hay una sola vida. El canvas muestra el charco de puré, `¡PAPILLA!` y el puntaje, con `status: "gameover"`. No hay victoria. Con FIN muestra `GAME OVER` en lugar de `¡PAPILLA!`.

**Puntos y nivel**

- **Distancia:** columnas entre la 4 y la más lejana alcanzada.
- **Nivel de una columna:** `1 + floor((columna − 5) / 25)`; el mercado es nivel 1. El nivel de la partida es el de la columna más lejana alcanzada: las columnas 5 a 29 son el nivel 1 y la 30 abre el nivel 2.
- **Puntos:** 5 × el nivel de la columna, una vez por columna. Retroceder no suma ni resta. Se suman al aterrizar, antes de comprobar el choque.

| Nivel    | Cámara                       | Carriles     | Puntos por columna |
| -------- | ---------------------------- | ------------ | ------------------ |
| 1        | 24 px/s (0,6 columnas/s)     | ×1,00        | 5                  |
| 3        | 40 px/s (1 columna/s)        | ×1,12        | 15                 |
| 6        | 64 px/s (1,6 columnas/s)     | ×1,30        | 30                 |
| 8        | 80 px/s (2 columnas/s, tope) | ×1,42        | 40                 |
| 11 o más | 80 px/s                      | ×1,60 (tope) | 5 × nivel          |

| Distancia                           | Puntos |
| ----------------------------------- | ------ |
| 25                                  | 125    |
| 50                                  | 375    |
| 100                                 | 1250   |
| 130 (partida buena, unos 2 minutos) | 2025   |
| 150                                 | 2625   |

El máximo de Arkanoid es 2080 y 40 frutas en Snake dan 1800: la escala es la misma. Llegar al límite de la base, 10 000 000, exigiría unas 10 000 columnas; la cámara a 2 columnas/s termina la partida mucho antes.

**Por qué siempre hay paso**

- El hueco útil de una calle dura `(S − L − 24) / velocidad`. El más corto es el de C3: 1,05 s en el nivel 1 y 0,66 s con el tope. Un salto dura 0,12 s.
- En el canal, el hueco sin picatoste pasa en 2 s como máximo. Con la cámara en su tope son 160 px, y Brava dispone de hasta 368.
- Los carriles vecinos van en sentidos opuestos, así que cambiar de carril compensa la deriva.
- Hay una isla segura de 13 filas como mucho cada 4 carriles.

**Aspecto**

| Elemento               | Dibujo                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| Brava                  | Óvalo de 26×32 en `--yellow` con borde blanco, dos ojos, tres motas y un brote en `--green` |
| Pasapurés              | Cilindro vertical gris perforado con borde en `--magenta` y una manivela que gira           |
| Triciclos y motos      | Siluetas geométricas en `--magenta`                                                         |
| Furgonetas y cisternas | Siluetas geométricas en `--cyan`, con faros en el sentido de la marcha                      |
| Calle                  | `#12121c` con líneas discontinuas                                                           |
| Canal                  | Caldo `#3d1f00` con burbujas                                                                |
| Picatostes             | Rectángulos redondeados `#e8963a`                                                           |
| Islas y mercado        | Franjas oscuras con detalles en `--green`                                                   |
| Texto                  | Blanco                                                                                      |

**HUD:** `SCORE` a la izquierda, `NIVEL` al centro y `DISTANCIA` a la derecha.

**Sonido:** tonos de Web Audio, con volumen general 0,15.

| Evento         | Tono                                          |
| -------------- | --------------------------------------------- |
| Salto          | Onda cuadrada, 330 → 440 Hz, 0,05 s           |
| Subir de nivel | Triangular: 392, 494 y 659 Hz, 0,1 s cada uno |
| Final          | Diente de sierra, 220 → 55 Hz, 0,35 s         |

El `AudioContext` se crea con la primera tecla de juego, cuando el navegador ya lo permite, y `destroy` lo cierra. `setMuted` pone la ganancia general a 0 y puede llegar antes de que exista el contexto.

## Implementation plan

1. Crear `lib/games/papilla.ts` según las reglas de «Motor» de `.claude/skills/add-game/SKILL.md` y registrarlo en `lib/games/index.ts` con `sound: true` y el `label` «Papilla: flechas o teclas W, A, S, D para saltar». Dejar los números como constantes al inicio. Orden: comienzo fijo con saltos, tráfico y canal; cámara y pasapurés; generación, puntos y niveles; HUD y sonido.
2. Diseñar `.cover-papilla` en `app/globals.css` con `/frontend-design`: una patata amarilla con ojos que corre hacia la derecha; detrás, el cilindro perforado del pasapurés con borde magenta; delante, una franja de asfalto con un vehículo cian y otra de caldo naranja oscuro con dos picatostes. Las franjas son verticales.
3. Pruebas:
   - `player.spec.ts`: añadir `papilla` a la lista.
   - `papilla.spec.ts`, atropello: pulsar → una vez. En la columna 5 pasa un triciclo antes de 3,33 s y el modal se abre solo con `5`.
   - `papilla.spec.ts`, pasapurés: pulsar ↑ y esperar. Brava está a 180 px y la cámara avanza a 24 px/s, así que la alcanza a los 5,3 s. El modal se abre solo con `0`; la comprobación necesita un límite de 10 s, mayor que el de Playwright por defecto.
   - `papilla.spec.ts`, calle y canal: `page.clock.install()` antes de abrir la página, `page.clock.pauseAt()` con el canvas visible, y 8 pulsaciones de → con `page.clock.runFor(520)` entre cada dos. Los valores `y0` dejan libre ese recorrido hasta la isla de la columna 12. Después, `page.clock.resume()` y FIN: el modal muestra `40`. No interviene el azar, que empieza en la columna 13.
   - `home.spec.ts` (stat: 5) y `leaderboard.spec.ts` (5 filas, 5 jugables, pestaña `PAPILLA` al final).
4. Con `npx tsc --noEmit` y `npm run lint` sin errores, insertar la fila en Supabase y guardar la migración.
5. Ejecutar `npm run build`, `npm run lint` y `npm run test:e2e`, regenerar la captura del home y jugar una partida manual sin guardar la puntuación.

## Acceptance criteria

- [ ] Ni el `id`, ni el título, ni el `label`, ni los textos contienen «Frogger»; la protagonista es una patata y no hay imágenes, mapas ni sonidos de otro juego.
- [ ] `/games` muestra 5 juegos; `PAPILLA` aparece con el filtro `ARCADE`, con su portada propia, y abre su ficha.
- [ ] El salón de la fama tiene la pestaña `PAPILLA`.
- [ ] Carriles, cámara y pasapurés esperan quietos hasta la primera tecla.
- [ ] Brava salta con las flechas y con WASD, una casilla por pulsación, y la página no hace scroll.
- [ ] Mantener una tecla no repite el salto, y una pulsación durante un salto se aplica al terminarlo.
- [ ] Un salto fuera del tablero se ignora.
- [ ] Las columnas 0–12 son siempre iguales y coinciden con sus tablas.
- [ ] Desde la columna 13 se alternan tramos de calle y de canal separados por una isla, con 2 o 3 carriles, y hasta 4 desde el nivel 3.
- [ ] Dos carriles seguidos de un tramo nunca tienen el mismo tipo ni el mismo sentido.
- [ ] Tocar un vehículo, caer al caldo, salir del tablero sobre un picatoste o ser alcanzada por el pasapurés termina la partida.
- [ ] Sobre un picatoste, Brava se mueve con él; al volver a tierra queda centrada en una fila.
- [ ] La cámara avanza sola a la velocidad del nivel, no retrocede y mantiene a Brava a 420 px o menos del borde izquierdo.
- [ ] Cada columna nueva suma 5 × nivel una sola vez; retroceder no suma.
- [ ] Cada 25 columnas sube el nivel, la cámara acelera hasta 80 px/s y los carriles nuevos, hasta ×1,6.
- [ ] Al perder, el canvas muestra `¡PAPILLA!` y se abre el modal con la puntuación real. FIN muestra `GAME OVER` y hace lo mismo.
- [ ] Puntos, nivel y distancia aparecen una sola vez, dentro del canvas.
- [ ] Suenan el salto, la subida de nivel y el final. SILENCIAR los corta y ACTIVAR SONIDO los devuelve.
- [ ] PAUSA congela carriles y cámara, ignora los saltos y REANUDAR continúa sin cambios bruscos.
- [ ] Guardar envía `{ game_id: "papilla", player, score }` a Supabase (insert interceptado en las pruebas).
- [ ] Escribir las iniciales con W, A, S o D funciona y no afecta al juego.
- [ ] «JUGAR DE NUEVO» empieza en la columna 4 con 0 puntos, nivel 1 y el comienzo fijo.
- [ ] Al salir y volver hay un solo bucle de juego, no suena nada de la partida anterior y no queda el modal.
- [ ] En 390 px de ancho no hay scroll horizontal.
- [ ] Asteroides, Tetris, Arkanoid y Snake se comportan igual que antes.
- [ ] La migración local y la remota tienen la misma versión.
- [ ] `npm run build`, `npm run lint` y `npm run test:e2e` terminan sin errores.

## Decisions taken and discarded

- **Juego original, sin copiar Frogger** — restricción del encargo.
- **Diferencia con las otras variantes** — aquí el terreno no acaba, la cámara empuja y hay una sola vida: cuenta la distancia. En `01-papilla-cruce` se cruza una pantalla fija 10 veces contra el reloj. En `03-papilla-rescate` se recogen patatitas que forman una fila y cuenta cuántas se entregan juntas.
- **Una sola variante** — las tres comparten `games.id = papilla`, así que solo se puede implementar una.
- **Interpretación del tema** — propuesta del agente: «papilla» se toma al pie de la letra. La protagonista es una patata, y tráfico, caldo y pasapurés la convierten en puré.
- **Avance de izquierda a derecha con carriles verticales** — propuesta del agente. Aprovecha el ancho del canvas y separa el mapa del clásico, que se recorre de abajo arriba.
- **Una sola vida** — propuesta del agente. Con terreno infinito, varias vidas solo alargan la partida y obligan a decidir dónde reaparecer.
- **Perseguidor en lugar de reloj** — propuesta del agente. Se ve cuánto margen queda sin mirar el HUD.
- **Velocidad fijada al crear el carril** — propuesta del agente. Ningún carril cambia de ritmo mientras se cruza.
- **Comienzo fijo de 12 columnas** — propuesta del agente. Enseña calle y canal, y permite probar los dos sin azar; `y0` se calculó para un salto cada 0,5 s desde la fila 6.
- **Sonidos sintetizados** — propuesta del agente. Son propios, no pesan y no tienen licencia que comprobar.
- **Portada nueva** — propuesta del agente. `cover-rana` existe, pero muestra un punto verde sobre agua y pertenece a la maqueta `RANARIA`.
- **Sustituye a `RANARIA`** — propuesta del agente. Esa sugerencia pendiente de `references/game-suggestions-to-do.md` usa la misma mecánica; no conviene hacer las dos.

## Identified risks

- **Parecido con los cruces infinitos conocidos:** la estructura recuerda a Crossy Road. La vista cenital, el avance horizontal, el pasapurés y la paleta propia lo separan; la restricción del alcance lo exige.
- **El azar pesa en la puntuación:** unas partidas encadenan tramos más fáciles que otras. Los tipos de carril tienen huecos parecidos y la cámara iguala el ritmo.
- **Dificultad sin probar:** la velocidad de la cámara decide cuánto dura la partida y no se ha jugado. Va como constante para ajustarla; si cambia la del nivel 1, hay que revisar la prueba del pasapurés.
- **Final brusco:** una vida puede saber a poco. La partida se reinicia en un clic y el comienzo fijo es fácil.
- **Generación con fallos ocultos:** un error en los tramos solo aparece lejos del inicio. La partida manual debe pasar de la columna 55, donde empieza el nivel 3 y aparecen tramos de 4 carriles.
- **Catálogo compartido:** la fila es visible para todos en cuanto se inserta, aunque el código aún no esté desplegado.
- **Móvil sin teclado:** el juego se ve, pero no se puede jugar hasta la spec de controles táctiles.
