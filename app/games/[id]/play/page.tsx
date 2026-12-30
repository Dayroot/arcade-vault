import { notFound } from "next/navigation";
import { Suspense } from "react";
import GamePlayer from "@/components/GamePlayer";
import { getGame } from "@/lib/queries";

export default function GamePlayerPage({ params }: PageProps<"/games/[id]/play">) {
  return (
    <Suspense fallback={<p className="loading">Cargando juego…</p>}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: Pick<PageProps<"/games/[id]/play">, "params">) {
  const { id } = await params;
  const game = await getGame(id);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
