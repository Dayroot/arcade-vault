import { ARKANOID_LEVELS, createArkanoid } from "@/lib/games/arkanoid";
import { createAsteroids } from "@/lib/games/asteroids";
import { createSnake } from "@/lib/games/snake";
import { createTetris } from "@/lib/games/tetris";

/** Lo mínimo que React necesita de cualquier juego; cada motor puede enviar más campos. */
export type GameState = {
  score: number;
  status: "playing" | "dead" | "gameover";
  level?: number;
};

/** Temática visual de un juego: cambia el dibujo, nunca las reglas. */
export type SkinId = "neon" | "retro" | "clasico";

export const SKIN_NAMES: Record<SkinId, string> = {
  neon: "NEÓN",
  retro: "RETRO",
  clasico: "CLÁSICO",
};

export type GameEngine = {
  setSkin?: (skin: SkinId) => void;
  setPaused: (paused: boolean) => void;
  end: () => void;
  restart: () => void;
  goToLevel?: (level: number) => void;
  setMuted?: (muted: boolean) => void;
  destroy: () => void;
};

type CreateGame = (
  canvas: HTMLCanvasElement,
  callbacks: { onStateChange: (state: GameState) => void },
) => GameEngine;

/** Motores por `games.id`. Con `levels`, la pausa ofrece saltar a cualquiera; con `sound`, hay botón de sonido; con `skins`, hay selector y el primero es el predeterminado. */
export const ENGINES: Record<
  string,
  {
    create: CreateGame;
    label: string;
    levels?: number;
    sound?: boolean;
    skins?: SkinId[];
  }
> = {
  asteroides: {
    create: createAsteroids,
    skins: ["neon", "retro", "clasico"],
    label: "Asteroides: flechas para rotar y propulsar, Espacio para disparar",
  },
  tetris: {
    create: createTetris,
    skins: ["neon", "retro", "clasico"],
    label:
      "Tetris: flechas izquierda y derecha para mover, arriba o X para rotar, abajo para bajar, Espacio para soltar",
  },
  arkanoid: {
    create: createArkanoid,
    skins: ["clasico", "neon", "retro"],
    label: "Arkanoid: ratón o flechas izquierda y derecha para mover la paleta",
    levels: ARKANOID_LEVELS,
    sound: true,
  },
  snake: {
    create: createSnake,
    skins: ["neon", "retro", "clasico"],
    label: "Snake: flechas o teclas W, A, S, D para girar",
  },
};
