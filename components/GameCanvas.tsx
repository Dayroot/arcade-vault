"use client";

import { useEffect, useRef, type RefObject } from "react";
import {
  ENGINES,
  type GameEngine,
  type GameState,
  type SkinId,
} from "@/lib/games";

export default function GameCanvas({
  gameId,
  engineRef,
  muted,
  skin,
  onStateChange,
}: {
  gameId: string;
  engineRef: RefObject<GameEngine | null>;
  muted: boolean;
  skin?: SkinId;
  onStateChange: (state: GameState) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const engine = ENGINES[gameId].create(canvasRef.current!, {
      onStateChange,
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [gameId, engineRef, onStateChange]);

  // Después del anterior: un motor recién creado también recibe el valor.
  useEffect(() => {
    engineRef.current?.setMuted?.(muted);
  }, [gameId, engineRef, onStateChange, muted]);

  useEffect(() => {
    if (skin) engineRef.current?.setSkin?.(skin);
  }, [gameId, engineRef, onStateChange, skin]);

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      width={800}
      height={600}
      role="img"
      aria-label={ENGINES[gameId].label}
    />
  );
}
