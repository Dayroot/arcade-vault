"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="empty-scores" role="alert" style={{ padding: "96px 16px" }}>
      <div className="pixel neon-magenta">SEÑAL PERDIDA</div>
      <p>No pudimos cargar los datos del vault.</p>
      <button className="btn" onClick={() => retry()}>
        REINTENTAR
      </button>
    </div>
  );
}
