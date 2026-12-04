"use client";
import Link from "next/link";
import { Scale, X, ArrowUpRight } from "lucide-react";
import { useHabitat } from "./provider";
import { number, money } from "./property-card";
import { MortgageCalculator } from "./mortgage-calculator";
import { CatalogAnalytics } from "./catalog-analytics";
import type { Property } from "@/lib/types";
export function Comparison() {
  const app = useHabitat(),
    selected = app.properties.filter((p) => app.comparison.includes(p.id));
  const rows: [string, (p: Property) => string][] = [
    ["Precio", (p) => `${number(p.priceUf)} UF`],
    ["Precio por m² útil", (p) => `${number(p.priceUf / p.usableM2, 1)} UF/m²`],
    ["Superficie útil / total", (p) => `${p.usableM2} / ${p.totalM2} m²`],
    ["Dormitorios / baños", (p) => `${p.bedrooms} / ${p.bathrooms}`],
    ["Estacionamientos / bodegas", (p) => `${p.parking} / ${p.storage}`],
    ["Gastos comunes supuestos", (p) => money(p.commonExpensesClp)],
    [
      "Distancia directa al Metro (OSM)",
      (p) =>
        p.metroDistanceM === null
          ? "Sin dato"
          : `${number(p.metroDistanceM)} m`,
    ],
    [
      "Mascotas",
      (p) =>
        p.petsAllowed === null
          ? "No informado"
          : p.petsAllowed
            ? "Sí (demo)"
            : "No (demo)",
    ],
    [
      "Estado ilustrativo",
      (p) =>
        ({ available: "Disponible", reserved: "Reservado", sold: "Vendido" })[
          p.status
        ],
    ],
    [
      "Recorrido",
      (p) => (p.hasTour ? "Modelo 3D de demostración" : "No disponible"),
    ],
  ];
  return (
    <div className="page-wrap content-page">
      <header className="page-heading">
        <p className="eyebrow">TU SELECCIÓN / UNA MISMA PERSPECTIVA</p>
        <h1>
          Compara lo que <em>importa.</em>
        </h1>
        <p>
          Hasta tres departamentos, con los mismos criterios. Los datos y
          valores son ilustrativos; las distancias parten de ubicaciones
          ficticias.
        </p>
      </header>
      {selected.length ? (
        <>
          <div className="compare-scroll">
            <table className="comparison-table">
              <caption className="sr-only">
                Comparación de departamentos seleccionados
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    {selected.length} de 3 espacios
                    <Link href="/" className="text-button">
                      Añadir otro
                      <ArrowUpRight size={13} />
                    </Link>
                  </th>
                  {selected.map((p) => (
                    <th scope="col" key={p.id}>
                      <img
                        src={p.image}
                        alt={`Fotografía referencial de ${p.title}`}
                        width={350}
                        height={200}
                      />
                      <span className="small-muted">{p.commune}</span>
                      <h3>
                        <Link href={`/propiedades/${p.slug}`}>
                          {p.title}
                          <ArrowUpRight size={14} />
                        </Link>
                      </h3>
                      <button
                        onClick={() => app.toggleCompare(p.id)}
                        aria-label={`Retirar ${p.title} del comparador`}
                      >
                        <X size={13} />
                        Retirar
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {selected.map((p) => (
                      <td
                        key={p.id}
                        className={label === "Precio" ? "compare-price" : ""}
                      >
                        {get(p)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <MortgageCalculator key={selected[0].id} property={selected[0]} />
        </>
      ) : (
        <div className="empty-state">
          <Scale size={35} />
          <h3>Una decisión se entiende mejor en paralelo.</h3>
          <p>
            Añade hasta tres departamentos desde el icono de la balanza en cada
            ficha.
          </p>
          <Link className="button primary" href="/">
            Explorar departamentos
            <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
      <section className="analytics-section">
        <CatalogAnalytics properties={app.properties} />
      </section>
    </div>
  );
}
