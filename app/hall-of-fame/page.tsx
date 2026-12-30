import Link from "next/link";
import { Suspense } from "react";
import HallOfFame from "@/components/HallOfFame";
import { getAllGameLeaderboards, getGames, getGlobalLeaderboard } from "@/lib/queries";

async function Rankings() {
  const [games, global, byGame] = await Promise.all([getGames(), getGlobalLeaderboard(), getAllGameLeaderboards()]);
  const boards = [
    { id: "global", title: "GLOBAL", rows: global },
    ...games.map((g) => ({ id: g.id, title: g.title, rows: byGame.filter((r) => r.game_id === g.id) })),
  ];
  return <HallOfFame boards={boards} />;
}

export default function HallOfFamePage() {
  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <Suspense fallback={<p className="loading">Cargando ranking…</p>}>
        <Rankings />
      </Suspense>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/games" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
