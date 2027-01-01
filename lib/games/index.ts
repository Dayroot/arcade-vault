import { createAsteroids } from "@/lib/games/asteroids";
import { createTetris } from "@/lib/games/tetris";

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
  tetris: {
    create: createTetris,
    label: "Tetris: flechas izquierda y derecha para mover, arriba o X para rotar, abajo para bajar, Espacio para soltar",
  },
};
