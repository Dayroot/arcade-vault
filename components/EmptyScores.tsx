import Link from "next/link";

export default function EmptyScores({ href }: { href?: string }) {
  return (
    <div className="empty-scores">
      <div className="pixel neon-yellow">SÉ EL PRIMERO</div>
      <p>Todavía no hay puntuaciones guardadas.</p>
      {href && (
        <Link href={href} className="btn">
          JUGAR AHORA
        </Link>
      )}
    </div>
  );
}
