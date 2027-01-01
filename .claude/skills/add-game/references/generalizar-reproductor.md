# Preparar el reproductor para varios juegos (una sola vez)

La spec 05 dejó un `if` por `id` y aplazó la generalización hasta el segundo juego. El cambio es un registro de motores; no añadas más capas.

1. Crea `lib/games/index.ts`:

```ts
import { createAsteroids } from "@/lib/games/asteroids";

/** Lo mínimo que React necesita de cualquier juego; cada motor puede enviar más campos. */
export type GameState = { score: number; status: "playing" | "dead" | "gameover" };

export type GameEngine = {
  setPaused: (paused: boolean) => void;
  end: () => void;
  restart: () => void;
  destroy: () => void;
};

type CreateGame = (
  canvas: HTMLCanvasElement,
  callbacks: { onStateChange: (state: GameState) => void },
) => GameEngine;

/** Motores por `games.id`. */
export const ENGINES: Record<string, { create: CreateGame; label: string }> = {
  asteroides: {
    create: createAsteroids,
    label: "Asteroides: flechas para rotar y propulsar, Espacio para disparar",
  },
};
```

2. Renombra `components/AsteroidsCanvas.tsx` a `components/GameCanvas.tsx` con `git mv`. Recibe además `gameId: string`, obtiene `create` y `label` de `ENGINES[gameId]`, usa los tipos `GameEngine` y `GameState`, añade `gameId` a las dependencias del efecto y cambia la clase a `game-canvas`.
3. En `app/globals.css`, renombra `.asteroids-canvas` a `.game-canvas`.
4. En `components/GamePlayer.tsx`, cambia `isAsteroids` por `const hasEngine = game.id in ENGINES;`, usa los tipos nuevos y dibuja `<GameCanvas gameId={game.id} …>`. El resto de la lógica (limpieza al salir, `runRef`, guardado) no cambia.
5. Renombra `tests/e2e/asteroides.spec.ts` a `tests/e2e/player.spec.ts` con `git mv`. Envuelve las pruebas en `for (const id of ["asteroides"]) test.describe(id, () => { … })`, y usa `id` en la ruta y en el `game_id` esperado.
6. Ejecuta `npx tsc --noEmit`, `npm run lint` y `npx playwright test player` antes de seguir. Asteroides debe comportarse igual que antes.

Anota este cambio en el plan y en las decisiones de la spec del juego nuevo.
