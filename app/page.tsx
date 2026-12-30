import Link from "next/link";
import { FeatureIcon, FloatingSilhouettes } from "@/components/HomeArt";
import Reveal from "@/components/Reveal";
import { Suspense } from "react";
import EmptyScores from "@/components/EmptyScores";
import { formatAgo, formatScore } from "@/lib/data";
import { getGames, getRecentScores, getTopToday } from "@/lib/queries";

const FEATURES = [
  { icon: "GAMEPAD", title: "JUEGOS CLÁSICOS", desc: "Arkanoid, Tetris, Snake y muchos más. Los mejores arcades de todos los tiempos en un solo lugar.", color: "cyan" },
  { icon: "FREE", title: "100% GRATIS", desc: "Sin suscripciones, sin pagos ocultos. Todos los juegos disponibles de forma gratuita.", color: "yellow" },
  { icon: "TROPHY", title: "LADDER BOARDS", desc: "Compite con jugadores de todo el mundo. Escala el ranking y demuestra quién es el mejor.", color: "magenta" },
  { icon: "ROCKET", title: "SIEMPRE CRECIENDO", desc: "Agregamos nuevos juegos constantemente. Vuelve seguido, siempre habrá algo nuevo que jugar.", color: "green" },
] as const;

const STATS = [
  { n: "MILES", unit: "DE PARTIDAS", sub: "JUGADAS CADA DÍA" },
  { n: "GLOBAL", unit: "RANKING", sub: "COMPITE CON EL MUNDO" },
];

const PERKS = [
  "Acceso a todos los juegos",
  "Ranking global y salón de la fama",
  "Sin anuncios entre partidas",
  "Guarda tus puntuaciones",
  "Nuevos juegos cada mes",
  "Funciona en cualquier navegador",
];

const FAQ = [
  { q: "¿REALMENTE ES GRATIS?", a: "Sí. Arcade Vault es un proyecto sin fines de lucro hecho por amor a los clásicos. No hay versión \"premium\" escondida." },
  { q: "¿NECESITO CREAR CUENTA?", a: "No. Puedes jugar como invitado. Si quieres guardar tu puntuación y aparecer en el ranking, regístrate en 10 segundos." },
  { q: "¿CÓMO SOBREVIVEN SIN COBRAR?", a: "Es un proyecto comunitario. Si te gusta, compártelo. Esa es toda la moneda que aceptamos." },
];

function SectionHead({ kicker, color, title }: { kicker: string; color: string; title: string }) {
  return (
    <div className="section-head">
      <div className={`kicker pixel neon-${color}`}>{`// ${kicker}`}</div>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule"></div>
    </div>
  );
}

async function MiniRail() {
  const games = await getGames();
  return (
    <div className="mini-rail">
      {games.slice(0, 6).map((g) => (
        <Link key={g.id} href={`/games/${g.id}`} className="mini-card">
          <div className="mini-cover">
            <div className={`cover-bg ${g.cover}`}></div>
          </div>
          <div className="mini-meta">
            <div className="mini-title">{g.title}</div>
            <div className="mini-cat">{g.cat}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}

function Stat({ n, unit, sub }: { n: string; unit: string; sub: string }) {
  return (
    <div className="stat-block">
      <div className="stat-n neon-yellow">{n}</div>
      <div className="stat-u pixel">{unit}</div>
      <div className="stat-s">{sub}</div>
    </div>
  );
}

async function GameCount() {
  const games = await getGames();
  return <Stat n={String(games.length)} unit={games.length === 1 ? "JUEGO" : "JUEGOS"} sub="Y CONTANDO" />;
}

async function RecentScores() {
  const rows = await getRecentScores();
  if (rows.length === 0) return <EmptyScores />;
  return (
    <div className="ticker">
      {rows.map((r, i) => (
        <div key={r.id} className="tick-row" style={{ animationDelay: `${i * 60}ms` }}>
          <span className={`tk-p neon-${r.games.color}`}>{r.player}</span>
          <span className="tk-mid">▸ {r.games.title}</span>
          <span className="tk-s">+{formatScore(r.score)}</span>
          <span className="tk-t">{formatAgo(r.created_at)}</span>
        </div>
      ))}
    </div>
  );
}

async function TopToday() {
  const rows = await getTopToday();
  if (rows.length === 0) return <EmptyScores />;
  return (
    <div className="top-list">
      {rows.map((r, i) => (
        <div key={r.player} className={`top-row${i < 3 ? ` top${i + 1}` : ""}`}>
          <span className="tp-rk">#{String(i + 1).padStart(2, "0")}</span>
          <span className="tp-bar">
            <span className="tp-fill" style={{ width: `${rows[0].score ? (r.score / rows[0].score) * 100 : 0}%` }}></span>
          </span>
          <span className="tp-p">{r.player}</span>
          <span className="tp-s">{formatScore(r.score)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className="home fade-in">
      <section className="home-hero">
        <FloatingSilhouettes />
        <div className="home-hero-inner">
          <div className="hero-eyebrow pixel neon-yellow">
            ▸ INSERTA UNA MONEDA<span className="blink">_</span>
          </div>
          <h1 className="home-title">
            <span className="line-1">EL ARCADE</span>
            <span className="line-2">CLÁSICO ESTÁ</span>
            <span className="line-3">DE VUELTA</span>
          </h1>
          <p className="home-sub">
            Juega los mejores clásicos directamente en tu navegador.
            <br />
            Sin descargas. Sin costo. Solo diversión.
          </p>
          <div className="home-ctas">
            <Link href="/games" className="btn xl pulse">▶ EXPLORAR JUEGOS</Link>
            <Link href="/login" className="btn xl magenta">✦ CREAR CUENTA</Link>
          </div>
          <div className="hero-scroll" aria-hidden="true">
            <span>DESLIZA</span>
            <span className="arrow">▼</span>
          </div>
        </div>
      </section>

      <Reveal className="home-section">
        <SectionHead kicker="01" color="magenta" title="¿POR QUÉ ARCADE VAULT?" />
        <div className="feature-grid">
          {FEATURES.map((f, i) => (
            <div key={f.title} className={`feature-card ${f.color}`} style={{ transitionDelay: `${i * 80}ms` }}>
              <FeatureIcon kind={f.icon} />
              <div className="ft-title pixel">{f.title}</div>
              <div className="ft-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal className="home-section">
        <SectionHead kicker="02" color="cyan" title="JUEGOS DISPONIBLES AHORA" />
        <Suspense fallback={<p className="loading">Cargando juegos…</p>}>
          <MiniRail />
        </Suspense>
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <Link href="/games" className="btn lg">VER TODOS LOS JUEGOS →</Link>
        </div>
      </Reveal>

      <Reveal className="home-stats">
        <div className="stats-inner">
          <Suspense fallback={<Stat n="…" unit="JUEGOS" sub="Y CONTANDO" />}>
            <GameCount />
          </Suspense>
          {STATS.map((s) => (
            <Stat key={s.unit} {...s} />
          ))}
        </div>
      </Reveal>

      <Reveal className="home-section">
        <SectionHead kicker="03" color="yellow" title="ACTIVIDAD EN VIVO" />
        <div className="activity-grid">
          <div className="activity-card">
            <div className="ac-head">
              <div className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</div>
            </div>
            <Suspense fallback={<p className="loading">Cargando puntuaciones…</p>}>
              <RecentScores />
            </Suspense>
          </div>

          <div className="activity-card">
            <div className="ac-head">
              <div className="ac-title pixel neon-magenta">▸ TOP JUGADORES · HOY</div>
              <Link href="/hall-of-fame" className="lb-link">VER SALÓN →</Link>
            </div>
            <Suspense fallback={<p className="loading">Cargando ranking…</p>}>
              <TopToday />
            </Suspense>
          </div>
        </div>
      </Reveal>

      <Reveal className="home-section">
        <SectionHead kicker="04" color="green" title="PRECIOS" />
        <div className="pricing-grid">
          <div className="price-card">
            <div className="pc-label pixel">PLAN ÚNICO</div>
            <div className="pc-name pixel">JUGADOR VAULT</div>
            <div className="pc-amount">
              <span className="pc-amount-n">$0</span>
              <span className="pc-amount-u">/ SIEMPRE</span>
            </div>
            <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
            <ul className="pc-list">
              {PERKS.map((p) => (
                <li key={p}>✔ {p}</li>
              ))}
            </ul>
            <Link href="/login" className="btn xl pulse" style={{ width: "100%", textAlign: "center" }}>
              EMPEZAR GRATIS →
            </Link>
            <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
            <div className="pc-stamp pixel">
              FREE
              <br />
              PLAY
            </div>
          </div>

          <div className="pricing-faq">
            {FAQ.map((f) => (
              <div key={f.q} className="faq-item">
                <div className="faq-q pixel">{f.q}</div>
                <div className="faq-a">{f.a}</div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal className="home-final">
        <h2 className="final-title pixel">¿LISTO PARA JUGAR?</h2>
        <Link href="/games" className="btn xl pulse final-cta">INSERTAR MONEDA →</Link>
        <div className="final-tag">Gratis. Sin registro obligatorio. Empieza en segundos.</div>
      </Reveal>
    </div>
  );
}
