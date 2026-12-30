"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AsteroidsCanvas, { type AsteroidsEngine } from "@/components/AsteroidsCanvas";
import { normalizePlayer, type Game } from "@/lib/data";
import type { AsteroidsState } from "@/lib/games/asteroids";
import { createClient } from "@/lib/supabase/client";
import { useSessionUser } from "@/lib/useSessionUser";

const SCORE = 0;
const LIVES = 3;
const LEVEL = 1;

export default function GamePlayer({ game }: { game: Game }) {
  const router = useRouter();
  const sessionUser = useSessionUser();

  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error">("idle");
  // Cambia al reiniciar o salir: una respuesta tardía no marca la partida siguiente.
  const runRef = useRef(0);
  const name = normalizePlayer(sessionUser?.name ?? typedName);

  const isAsteroids = game.id === "asteroides";
  const engineRef = useRef<AsteroidsEngine>(null);
  const [engineState, setEngineState] = useState<AsteroidsState | null>(null);
  const score = isAsteroids ? (engineState?.score ?? 0) : SCORE;
  const isOver = isAsteroids ? engineState?.status === "gameover" : over;

  // Con cacheComponents la ruta se oculta sin desmontarse: la partida no debe sobrevivir.
  useLayoutEffect(() => {
    if (!isAsteroids) return;
    const run = runRef;
    return () => {
      run.current++;
      setEngineState(null);
      setPaused(false);
      setSave("idle");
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
    runRef.current++;
    setSave("idle");
  };

  const handleSave = async () => {
    const run = runRef.current;
    setSave("saving");
    const { error } = await createClient().from("scores").insert({ game_id: game.id, player: name, score });
    if (run === runRef.current) setSave(error ? "error" : "saved");
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name || "INVITADO"}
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
            {game.playable &&
              (save === "saved" ? (
                <div className="toast-saved" role="status">▸ PUNTUACIÓN GUARDADA_</div>
              ) : (
                <>
                  <div className="input-row">
                    {sessionUser ? (
                      <div className="player-name pixel">{name}</div>
                    ) : (
                      <input
                        value={typedName}
                        onChange={(e) => setTypedName(e.target.value.toUpperCase().slice(0, 10))}
                        placeholder="TUS INICIALES"
                        aria-label="Tus iniciales"
                      />
                    )}
                    <button className="btn yellow" onClick={handleSave} disabled={!name || save === "saving"}>
                      {save === "saving" ? "GUARDANDO…" : "GUARDAR PUNTUACIÓN"}
                    </button>
                  </div>
                  {save === "error" && (
                    <p className="save-error" role="alert">
                      No se pudo guardar. Revisa tu conexión y vuelve a intentarlo.
                    </p>
                  )}
                </>
              ))}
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
