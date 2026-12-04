export default function Loading() {
  return (
    <section className="page-wrap" aria-busy="true">
      <p role="status">Preparando tu próximo recorrido…</p>
      <div className="skeleton-grid">
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton" />
        ))}
      </div>
    </section>
  );
}
