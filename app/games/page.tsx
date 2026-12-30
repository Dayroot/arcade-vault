import Link from "next/link";
import { Suspense } from "react";
import GameLibrary from "@/components/GameLibrary";
import { getGames } from "@/lib/queries";

async function Catalog() {
  return <GameLibrary games={await getGames()} />;
}

export default function LibraryPage() {
  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
        <Link href="/games/list" className="list-link">
          Ver el catálogo en lista
        </Link>
      </section>

      <Suspense fallback={<p className="loading">Cargando juegos…</p>}>
        <Catalog />
      </Suspense>
    </div>
  );
}
