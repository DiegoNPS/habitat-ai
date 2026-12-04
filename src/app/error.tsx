"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <section className="page-wrap empty-state">
      <h1>No pudimos cargar esta vista.</h1>
      <p>
        Tus datos guardados siguen en este navegador. Intenta cargarla de nuevo.
      </p>
      <button className="button primary" onClick={reset}>
        Reintentar
      </button>
    </section>
  );
}
