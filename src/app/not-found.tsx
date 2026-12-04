import Link from "next/link";
export default function NotFound() {
  return (
    <section className="page-wrap empty-state">
      <p className="eyebrow">404 / HABITAT</p>
      <h1>Este espacio no está en el catálogo.</h1>
      <p>Vuelve a explorar los departamentos disponibles en la demostración.</p>
      <Link className="button primary" href="/">
        Explorar departamentos
      </Link>
    </section>
  );
}
