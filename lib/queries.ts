import { cache } from "react";
import type { Game, LeaderRow, NeonColor } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

// Lecturas de servidor. Usan cookies(): llamarlas siempre dentro de <Suspense>.
// Un fallo lanza y lo atrapa app/error.tsx.
function unwrap<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data as T;
}

export const getGames = cache(async (): Promise<Game[]> => {
  const db = await createClient();
  return unwrap(await db.from("games_with_stats").select("*").order("sort_order"));
});

export async function getGame(id: string): Promise<Game | null> {
  const db = await createClient();
  return unwrap(await db.from("games_with_stats").select("*").eq("id", id).maybeSingle());
}

export async function getGameLeaderboard(gameId: string, limit: number): Promise<LeaderRow[]> {
  const db = await createClient();
  return unwrap(
    await db.from("game_leaderboard").select("player, score, created_at").eq("game_id", gameId)
      .order("score", { ascending: false }).order("created_at").limit(limit),
  );
}

// ponytail: la API corta en 1000 filas (riesgo aceptado en la spec); paginar o calcular el puesto en SQL si se llega.
export async function getAllGameLeaderboards(): Promise<(LeaderRow & { game_id: string })[]> {
  const db = await createClient();
  return unwrap(
    await db.from("game_leaderboard").select("game_id, player, score, created_at")
      .order("score", { ascending: false }).order("created_at"),
  );
}

export async function getGlobalLeaderboard(): Promise<LeaderRow[]> {
  const db = await createClient();
  return unwrap(
    await db.from("global_leaderboard").select("*").order("score", { ascending: false }).order("created_at"),
  );
}

export async function getTopToday(): Promise<LeaderRow[]> {
  const db = await createClient();
  return unwrap(
    await db.from("top_today").select("*").order("score", { ascending: false }).order("created_at").limit(5),
  );
}

export async function getRecentScores() {
  const db = await createClient();
  const rows = unwrap(
    await db.from("scores").select("id, player, score, created_at, games(title, color)")
      .order("created_at", { ascending: false }).limit(7),
  );
  // Sin tipos generados, supabase-js cree que la relación es un arreglo; es un objeto.
  return rows as unknown as (LeaderRow & { id: number; games: { title: string; color: NeonColor } })[];
}
