"use client";

import { useEffect, useRef, type RefObject } from "react";
import { createAsteroids, type AsteroidsState } from "@/lib/games/asteroids";

export type AsteroidsEngine = ReturnType<typeof createAsteroids>;

export default function AsteroidsCanvas({
  engineRef,
  onStateChange,
}: {
  engineRef: RefObject<AsteroidsEngine | null>;
  onStateChange: (state: AsteroidsState) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const engine = createAsteroids(canvasRef.current!, { onStateChange });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [engineRef, onStateChange]);

  return (
    <canvas
      ref={canvasRef}
      className="asteroids-canvas"
      width={800}
      height={600}
      role="img"
      aria-label="Asteroides: flechas para rotar y propulsar, Espacio para disparar"
    />
  );
}
