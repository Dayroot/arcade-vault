"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AsteroidsCanvas, { type AsteroidsEngine } from "@/components/AsteroidsCanvas";
import { GAMES } from "@/lib/data";
import type { AsteroidsState } from "@/lib/games/asteroids";
import { useSessionUser } from "@/lib/useSessionUser";

const SCORE = 0;
const LIVES = 3;
const LEVEL = 1;

export default function GamePlayer({ id }: { id: string }) {
  const router = useRouter();
  const game = GAMES.find((g) => g.id === id)!;
  const sessionUser = useSessionUser();

  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [name, setName] = useState(sessionUser?.name ?? "INVITADO");
  const [saved, setSaved] = useState(false);

  const isAsteroids = id === "asteroides";
  const engineRef = useRef<AsteroidsEngine>(null);
  const [engineState, setEngineState] = useState<AsteroidsState | null>(null);
  const score = isAsteroids ? (engineState?.score ?? 0) : SCORE;
  const isOver = isAsteroids ? engineState?.status === "gameover" : over;

  // Con cacheComponents la ruta se oculta sin desmontarse: la partida no debe sobrevivir.
  useLayoutEffect(() => {
    if (!isAsteroids) return;
    return () => {
      setEngineState(null);
      setPaused(false);
      setSaved(false);
    };
  }, [isAsteroids]);

  const togglePause = () => {
    engineRef.current?.setPaused(!paused);
    setPaused(!paused);
  };

  const finish = () => {
    if (!isAsteroids) return setOver(true);
    engineRef.current?.end();
    setPaused(false);
  };

  const restart = () => {
    engineRef.current?.restart();
    setPaused(false);
    setOver(false);
    setSaved(false);
  };

  const handleSave = () => {
    try {
      const all = JSON.parse(localStorage.getItem("av_scores") || "[]");
      all.push({ game: game.id, score, name, at: Date.now() });
      localStorage.setItem("av_scores", JSON.stringify(all));
    } catch {
      // localStorage no disponible
    }
    setSaved(true);
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          {!isAsteroids && (
            <>
              <div className="hud-stat">
                <div className="l">Puntuación</div>
                <div className="v">{SCORE.toLocaleString("es-ES")}</div>
              </div>
              <div className="hud-stat lives">
                <div className="l">Vidas</div>
                <div className="v">{"♥ ".repeat(LIVES).trim()}</div>
              </div>
              <div className="hud-stat level">
                <div className="l">Nivel</div>
                <div className="v">{String(LEVEL).padStart(2, "0")}</div>
              </div>
            </>
          )}
        </div>
        <div className="hud-actions">
          <button className="btn yellow" onClick={togglePause}>
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button className="btn magenta" onClick={finish}>
            FIN
          </button>
          <button className="btn ghost" onClick={() => router.push(`/games/${game.id}`)}>
            SALIR
          </button>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {isAsteroids ? (
            <AsteroidsCanvas engineRef={engineRef} onStateChange={setEngineState} />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div className="crt-content" style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}>
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div className="mono" style={{ fontSize: 11, color: "var(--ink-dim)", marginTop: 10, letterSpacing: "0.16em" }}>
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {isOver && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{score.toLocaleString("es-ES")}</div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.toUpperCase().slice(0, 10))}
                  placeholder="TUS INICIALES"
                />
                <button className="btn yellow" onClick={handleSave}>
                  GUARDAR PUNTUACIÓN
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            <div className="actions">
              <button className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <button className="btn magenta" onClick={() => router.push("/games")}>
                VOLVER AL VAULT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
