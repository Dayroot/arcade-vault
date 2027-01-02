"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import GameCanvas from "@/components/GameCanvas";
import { normalizePlayer, type Game } from "@/lib/data";
import {
  ENGINES,
  SKIN_NAMES,
  type GameEngine,
  type GameState,
  type SkinId,
} from "@/lib/games";
import { createClient } from "@/lib/supabase/client";
import { useSessionUser } from "@/lib/useSessionUser";

const SCORE = 0;
const LIVES = 3;
const LEVEL = 1;

export default function GamePlayer({ game }: { game: Game }) {
  const router = useRouter();
  const sessionUser = useSessionUser();

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const skins = ENGINES[game.id]?.skins;
  const [skin, setSkin] = useState(skins?.[0]);
  const [over, setOver] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  // Cambia al reiniciar o salir: una respuesta tardía no marca la partida siguiente.
  const runRef = useRef(0);
  const name = normalizePlayer(sessionUser?.name ?? typedName);

  const hasEngine = game.id in ENGINES;
  const engineRef = useRef<GameEngine>(null);
  const [engineState, setEngineState] = useState<GameState | null>(null);
  const levels = ENGINES[game.id]?.levels ?? 0;
  const score = hasEngine ? (engineState?.score ?? 0) : SCORE;
  const isOver = hasEngine ? engineState?.status === "gameover" : over;

  // Con cacheComponents la ruta se oculta sin desmontarse: la partida no debe sobrevivir.
  useLayoutEffect(() => {
    if (!hasEngine) return;
    const run = runRef;
    return () => {
      run.current++;
      setEngineState(null);
      setPaused(false);
      setSave("idle");
    };
  }, [hasEngine]);

  const togglePause = () => {
    engineRef.current?.setPaused(!paused);
    setPaused(!paused);
  };

  const goToLevel = (level: number) => {
    engineRef.current?.goToLevel?.(level);
    setPaused(false);
  };

  const finish = () => {
    if (!hasEngine) return setOver(true);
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
    const { error } = await createClient()
      .from("scores")
      .insert({ game_id: game.id, player: name, score });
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
          {!hasEngine && (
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
          {skins && (
            <select
              className="btn skin-select"
              aria-label="Tema"
              value={skin}
              onChange={(e) => {
                setSkin(e.target.value as SkinId);
                // Los motores ignoran las teclas que llegan de un select: devuelve el teclado al juego.
                // Espera un turno porque la lista, al cerrarse, le devuelve el foco.
                const select = e.target;
                setTimeout(() => select.blur());
              }}
            >
              {skins.map((id) => (
                <option key={id} value={id}>
                  {SKIN_NAMES[id]}
                </option>
              ))}
            </select>
          )}
          {ENGINES[game.id]?.sound && (
            <button className="btn" onClick={() => setMuted(!muted)}>
              {muted ? "ACTIVAR SONIDO" : "SILENCIAR"}
            </button>
          )}
          <button className="btn yellow" onClick={togglePause}>
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button className="btn magenta" onClick={finish}>
            FIN
          </button>
          <button
            className="btn ghost"
            onClick={() => router.push(`/games/${game.id}`)}
          >
            SALIR
          </button>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {hasEngine ? (
            <GameCanvas
              gameId={game.id}
              engineRef={engineRef}
              muted={muted}
              skin={skin}
              onStateChange={setEngineState}
            />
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
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
                {levels > 0 && (
                  <div
                    className="level-select"
                    role="group"
                    aria-labelledby="level-select-label"
                  >
                    <div id="level-select-label" className="mono">
                      SALTAR DE NIVEL · PUNTOS A 0
                    </div>
                    {Array.from({ length: levels }, (_, i) => i + 1).map(
                      (n) => (
                        <button
                          key={n}
                          className={`chip ${n === engineState?.level ? "active" : ""}`}
                          aria-label={`Nivel ${n}`}
                          aria-current={n === engineState?.level || undefined}
                          onClick={() => goToLevel(n)}
                        >
                          {n}
                        </button>
                      ),
                    )}
                  </div>
                )}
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
                <div className="toast-saved" role="status">
                  ▸ PUNTUACIÓN GUARDADA_
                </div>
              ) : (
                <>
                  <div className="input-row">
                    {sessionUser ? (
                      <div className="player-name pixel">{name}</div>
                    ) : (
                      <input
                        value={typedName}
                        onChange={(e) =>
                          setTypedName(
                            e.target.value.toUpperCase().slice(0, 10),
                          )
                        }
                        placeholder="TUS INICIALES"
                        aria-label="Tus iniciales"
                      />
                    )}
                    <button
                      className="btn yellow"
                      onClick={handleSave}
                      disabled={!name || save === "saving"}
                    >
                      {save === "saving" ? "GUARDANDO…" : "GUARDAR PUNTUACIÓN"}
                    </button>
                  </div>
                  {save === "error" && (
                    <p className="save-error" role="alert">
                      No se pudo guardar. Revisa tu conexión y vuelve a
                      intentarlo.
                    </p>
                  )}
                </>
              ))}
            <div className="actions">
              <button className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <button
                className="btn magenta"
                onClick={() => router.push("/games")}
              >
                VOLVER AL VAULT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
