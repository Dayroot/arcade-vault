import Link from "next/link";
import { Suspense } from "react";
import { formatScore } from "@/lib/data";
import { getGames } from "@/lib/queries";

async function CatalogTable() {
  const games = await getGames();

  return (
    <table className="catalog">
      <thead>
        <tr>
          <th>Juego</th>
          <th>Categoría</th>
          <th>Descripción</th>
          <th>Mejor score</th>
          <th>Partidas</th>
          <th>Jugable</th>
          <th>
            <span className="sr-only">Ficha</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {games.map((g) => (
          <tr key={g.id} style={{ "--game": `var(--${g.color})` } as React.CSSProperties}>
            <td className="c-title pixel">{g.title}</td>
            <td data-label="Categoría">{g.cat}</td>
            <td className="c-short">{g.short}</td>
            <td data-label="Mejor score" className="c-num">{formatScore(g.best)}</td>
            <td data-label="Partidas" className="c-num">{formatScore(g.plays)}</td>
            <td data-label="Jugable" className={g.playable ? "c-yes" : "c-no"}>{g.playable ? "Sí" : "No"}</td>
            <td className="c-go">
              <Link href={`/games/${g.id}`} className="btn" aria-label={`Ver ficha de ${g.title}`}>
                VER FICHA
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function CatalogPage() {
  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>CATÁLOGO</h1>
        <p>Todos los juegos del vault, con sus marcas.</p>
      </div>

      <Suspense fallback={<p className="loading">Cargando juegos…</p>}>
        <CatalogTable />
      </Suspense>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/games" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
