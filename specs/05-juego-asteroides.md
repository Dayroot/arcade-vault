# 05 — Juego Asteroides

**State:** Implemented
**Depends on:** 01
**Date:** 2026-12-29

**Objective:** Hacer jugable el juego de `references/started-games/02-asteroids/` en `/games/asteroides/play`, integrado al reproductor de la plataforma.

## Scope

**Incluido:**

- Entrada nueva `asteroides` en el catálogo, con su portada.
- Port de `game.js` a TypeScript, con las mismas reglas y física: rotación, propulsión, disparo, envolvimiento de bordes, asteroides que se parten, niveles, 3 vidas, invencibilidad, partículas y power-up de triple disparo.
- Colores neón de la plataforma en el canvas.
- HUD sin datos repetidos: el canvas dibuja puntos, nivel, vidas y temporizador 3x (como `game.js`); el reproductor de React oculta puntos, vidas y nivel en este juego y conserva jugador y botones.
- Botones PAUSA, FIN y SALIR funcionales en este juego.
- Modal de fin de juego con la puntuación real, guardada en `localStorage.av_scores`.
- Actualización de pruebas e2e y capturas afectadas por el noveno juego.

**Fuera de alcance:**

- Controles táctiles o de gamepad.
- Puntuaciones en Supabase, y mostrar las puntuaciones guardadas en el detalle o en el salón de la fama (siguen con datos mock).
- Sonido, OVNIs, hiperespacio y cualquier mecánica que `game.js` no tenga.
- Lógica de juego para los otros 8 juegos; siguen como maqueta, incluido `rocas`.
- Un sistema genérico de motores de juego o registro de juegos.
- Cambios en `references/`.

## Data model

Entrada nueva al final de `GAMES` en `lib/data.ts` (el tipo `Game` no cambia):

| Campo            | Valor                                                                                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `id`             | `asteroides`                                                                                               |
| `title`          | `ASTEROIDES`                                                                                               |
| `short`          | Sobrevive al campo de rocas y suma puntos.                                                                 |
| `long`           | Descripción con controles (← → rotar, ↑ propulsar, Espacio disparar), puntuación por tamaño y power-up 3x. |
| `cat`            | `SHOOTER`                                                                                                  |
| `cover`          | `cover-asteroides`                                                                                         |
| `color`          | `magenta`                                                                                                  |
| `best` / `plays` | `12600` / `1.2K` (mock, como el resto)                                                                     |

Contrato del motor, en `lib/games/asteroids.ts`:

```ts
export type AsteroidsState = {
  score: number;
  lives: number;
  level: number;
  status: "playing" | "dead" | "gameover";
};

export function createAsteroids(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStateChange: (state: AsteroidsState) => void; // al iniciar y cada vez que cambia un valor
  },
): {
  setPaused: (paused: boolean) => void;
  end: () => void; // botón FIN: fuerza el game over
  restart: () => void; // "JUGAR DE NUEVO"
  destroy: () => void; // cancela requestAnimationFrame y quita listeners
};
```

El motor conserva toda la funcionalidad y es el dueño del estado (sin variables a nivel de módulo). Con `onStateChange`, React mantiene una copia actualizada de lo que ocurre en la partida: la usa para abrir el modal con la puntuación final y queda disponible para la plataforma, sin dibujar otra vez lo que ya muestra el canvas.

Colores: nave `--cyan`, asteroides `--magenta`, balas y power-up `--yellow`, llama naranja, partículas y texto del canvas en blanco (el temporizador 3x en `--yellow`).

## Implementation plan

Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de Client Components y Cache Components (ver `AGENTS.md`). La portada y el encaje del canvas en el CRT se diseñan con `/frontend-design`.

1. Crear `lib/games/asteroids.ts`: port de `game.js` a `createAsteroids`, canvas lógico de 800×600. Diferencias con el original:
   - El game over dibuja `GAME OVER` y el puntaje, sin "ESPACIO PARA REINICIAR"; Espacio no reinicia.
   - El teclado hace `preventDefault` de ← → ↑ y Espacio solo con la partida en curso, y nunca si el foco está en un campo de texto.
   - Al pausar o perder el foco de la ventana se limpian las teclas pulsadas.
2. Agregar la entrada `asteroides` en `lib/data.ts` y `.cover-asteroides` en `app/globals.css`.
3. Crear `components/AsteroidsCanvas.tsx` (client): monta el motor en un `useEffect` y llama `destroy` al desmontar.
4. En `components/GamePlayer.tsx`, para `id === "asteroides"`: mostrar `AsteroidsCanvas` en lugar de la arena decorativa, ocultar puntos, vidas y nivel del HUD, conectar PAUSA, FIN y "JUGAR DE NUEVO", y guardar en estado lo que entrega `onStateChange` y abrir el modal con la puntuación cuando `status` es `gameover`. El resto de juegos no cambia.
5. Ajustar el canvas a la pantalla CRT: escala al ancho disponible conservando la proporción 4:3.
6. Actualizar `tests/e2e/home.spec.ts` (stat de juegos: 9), crear `tests/e2e/asteroides.spec.ts` (el canvas se ve, FIN abre el modal, guardar escribe en `av_scores`, escribir un espacio en el nombre no reinicia) y regenerar las capturas del home.
7. Ejecutar `npm run build`, `npm run lint`, `npm run test:e2e` y una partida manual.

## Acceptance criteria

- [ ] `/games` muestra 9 juegos; `ASTEROIDES` aparece con el filtro `SHOOTER` y abre su ficha.
- [ ] En `/games/asteroides/play` la nave rota con ← →, propulsa con ↑ y dispara con Espacio.
- [ ] La página no hace scroll al usar las flechas o Espacio durante la partida.
- [ ] Un asteroide grande suma 20, uno mediano 50 y uno pequeño 100.
- [ ] Puntos, vidas y nivel aparecen una sola vez, dentro del canvas; el HUD de React no los muestra en este juego.
- [ ] El power-up 3x aparece, dispara en abanico y expira a los 5 s.
- [ ] PAUSA congela el juego y REANUDAR continúa sin saltos.
- [ ] FIN, o perder la tercera vida, muestra `GAME OVER` en el canvas y abre el modal con la puntuación real.
- [ ] Guardar añade `{ game: "asteroides", score, name, at }` a `localStorage.av_scores`.
- [ ] La copia del estado en React (visible con React DevTools) coincide con el canvas al sumar puntos, perder una vida, subir de nivel y terminar.
- [ ] "JUGAR DE NUEVO" inicia una partida con 0 puntos, 3 vidas y nivel 1.
- [ ] Al salir del reproductor y volver, hay un solo bucle de juego (la nave no va al doble de velocidad) y no queda un modal de la partida anterior.
- [ ] En 390 px de ancho no hay scroll horizontal.
- [ ] Los otros 8 reproductores se ven igual que antes.
- [ ] `npm run build`, `npm run lint` y `npm run test:e2e` terminan sin errores.

## Decisions taken and discarded

- **Entrada nueva `asteroides`** — `rocas` y `asteroides` son juegos distintos (aclaración del usuario); `rocas` no cambia.
- **Indicadores solo en el canvas** — decisión del usuario: nada se ve duplicado.
- **React informado por callbacks** — decisión del usuario: el objetivo es integrar el juego en la app; el canvas mantiene la funcionalidad y notifica cada cambio de puntos, vidas, nivel y estado.
- **Solo el modal reinicia** — evita que Espacio reinicie mientras se escribe el nombre.
- **FIN termina la partida** con los puntos actuales; se descarta ocultar el botón.
- **Port a TypeScript en un módulo** — se descarta servir `game.js` en un iframe: no permite controlar la partida desde React ni guardar la puntuación.
- **Sin abstracción de motores** — con un solo juego basta un `if` por `id`; se generaliza con el segundo.
- **Puntuaciones en `localStorage`** — Supabase va en otra spec.
- **Solo teclado** — táctil queda para otra spec.

## Identified risks

- **`cacheComponents` activo:** al navegar, Next puede conservar el componente oculto y reejecutar sus efectos. Sin limpieza correcta quedan bucles duplicados o un modal antiguo.
- **Móvil sin teclado:** el juego se ve, pero no se puede jugar hasta la spec de controles táctiles.
- **Canvas escalado:** en pantallas angostas el HUD del canvas queda pequeño.
