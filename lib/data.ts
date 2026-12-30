// ===== lib/data.ts — tipos y utilidades compartidas. Los datos viven en Supabase. =====

export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export type Game = {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: GameCategory;
  cover: string;
  color: "cyan" | "magenta" | "green" | "yellow";
  playable: boolean;
  best: number | null;
  plays: number;
};

export type NeonColor = Game["color"];

export type SessionUser = {
  name: string;
};

export type LeaderRow = {
  player: string;
  score: number;
  created_at: string;
};

export const CATS: string[] = ["TODOS", "ARCADE", "PUZZLE", "SHOOTER", "VERSUS"];

/** Misma regla que el check de `scores.player`. */
export const normalizePlayer = (name: string) => name.trim().toUpperCase().slice(0, 10).trim();

export const formatScore = (score: number | null) => (score === null ? "—" : score.toLocaleString("es-ES"));

// Zona fija: servidor y navegador deben pintar la misma fecha.
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

export function formatAgo(iso: string) {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  if (min < 24 * 60) return `hace ${Math.floor(min / 60)} h`;
  return `hace ${Math.floor(min / (24 * 60))} d`;
}
