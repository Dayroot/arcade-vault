"use client";

import { useState } from "react";
import EmptyScores from "@/components/EmptyScores";
import { formatDate, formatScore, normalizePlayer, type LeaderRow } from "@/lib/data";
import { useSessionUser } from "@/lib/useSessionUser";

type Board = { id: string; title: string; rows: LeaderRow[] };

// Orden visual del podio: plata, oro, bronce.
const PODIUM = [
  { place: 2, medal: "silver" },
  { place: 1, medal: "gold" },
  { place: 3, medal: "bronze" },
];

export default function HallOfFame({ boards }: { boards: Board[] }) {
  const [tab, setTab] = useState(boards[0].id);
  const user = useSessionUser();

  const board = boards.find((b) => b.id === tab) ?? boards[0];
  const rows = board.rows.slice(0, 12);
  const mine = user ? board.rows.findIndex((r) => r.player === normalizePlayer(user.name)) : -1;

  return (
    <>
      <div className="hall-tabs">
        {boards.map((b) => (
          <button
            key={b.id}
            className={"chip" + (board.id === b.id ? " active" : "")}
            aria-pressed={board.id === b.id}
            onClick={() => setTab(b.id)}
          >
            {b.title}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyScores href={board.id === "global" ? "/games" : `/games/${board.id}`} />
      ) : (
        <>
          <div className="podium">
            {PODIUM.filter(({ place }) => rows[place - 1]).map(({ place, medal }) => {
              const r = rows[place - 1];
              return (
                <div key={medal} className={`podium-slot ${medal}`}>
                  {place === 1 && (
                    <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>
                      CAMPEÓN
                    </div>
                  )}
                  <div className="rank-num" style={place === 1 ? { fontSize: 36, marginTop: 4 } : undefined}>
                    {String(place).padStart(2, "0")}
                  </div>
                  <div className="name">{r.player}</div>
                  <div className="score" style={place === 1 ? { fontSize: 20 } : undefined}>
                    {formatScore(r.score)}
                  </div>
                  <div className="date">{formatDate(r.created_at)}</div>
                </div>
              );
            })}
          </div>

          <div className="hall-table">
            <div className="th">
              <div>RANGO</div>
              <div>JUGADOR</div>
              <div>PUNTUACIÓN</div>
              <div>FECHA</div>
            </div>
            {rows.map((r, i) => (
              <div
                key={`${board.id}-${r.player}`}
                className={"tr" + (i < 3 ? ` top${i + 1}` : "")}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="rk">#{String(i + 1).padStart(2, "0")}</div>
                <div className="pl">{r.player}</div>
                <div className="sc">{formatScore(r.score)}</div>
                <div className="dt">{formatDate(r.created_at)}</div>
              </div>
            ))}
            {mine >= 0 && (
              <>
                <div className="tr you-label">
                  ▸ TU MEJOR MARCA {board.id === "global" ? "GLOBAL" : `EN ${board.title}`}
                </div>
                <div className="tr you" style={{ animationDelay: `${rows.length * 50 + 50}ms` }}>
                  <div className="rk" style={{ color: "var(--yellow)" }}>
                    #{String(mine + 1).padStart(2, "0")}
                  </div>
                  <div className="pl" style={{ color: "var(--yellow)" }}>
                    {board.rows[mine].player}
                  </div>
                  <div className="sc" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
                    {formatScore(board.rows[mine].score)}
                  </div>
                  <div className="dt">{formatDate(board.rows[mine].created_at)}</div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
