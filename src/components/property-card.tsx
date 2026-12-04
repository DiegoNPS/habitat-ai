"use client";
import Link from "next/link";
import { Heart, Scale, BedDouble, Bath, ArrowUpRight, Box } from "lucide-react";
import type { Property } from "@/lib/types";
import { UF_REFERENCE } from "@/lib/data";
import { useHabitat } from "./provider";
export const money = (n: number) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(n);
export const number = (n: number, digits = 0) =>
  new Intl.NumberFormat("es-CL", { maximumFractionDigits: digits }).format(n);
export function PropertyCard({
  property: p,
  featured = false,
}: {
  property: Property;
  featured?: boolean;
}) {
  const app = useHabitat(),
    fav = app.favorites.includes(p.id),
    compare = app.comparison.includes(p.id);
  return (
    <article
      className={`property-card ${featured ? "featured" : ""}`}
      data-property-id={p.id}
    >
      <div className="property-image">
        <Link href={`/propiedades/${p.slug}`} tabIndex={-1} aria-hidden="true">
          <img
            src={p.image}
            alt={`Interior referencial para ${p.title} en ${p.commune}`}
            width={760}
            height={510}
            loading={featured ? "eager" : "lazy"}
          />
        </Link>
        <span className="image-label">
          {p.hasTour ? (
            <>
              <Box size={13} />
              Recorrido 3D
            </>
          ) : p.status === "available" ? (
            "Disponible"
          ) : p.status === "reserved" ? (
            "Reservado"
          ) : (
            "Vendido"
          )}
        </span>
        <button
          className={`favorite-button ${fav ? "saved" : ""}`}
          aria-label={`${fav ? "Quitar" : "Guardar"} ${p.title} en ${p.commune} ${fav ? "de" : "en"} favoritos`}
          aria-pressed={fav}
          onClick={() => void app.toggleFavorite(p.id)}
        >
          <Heart size={19} fill={fav ? "currentColor" : "none"} />
        </button>
        <span className="image-caption">Imagen referencial</span>
      </div>
      <div className="property-copy">
        <div className="property-location">
          {p.commune}
          <span>·</span>
          {p.neighborhood}
        </div>
        <h3>
          <Link href={`/propiedades/${p.slug}`}>
            {p.title}
            <ArrowUpRight size={17} />
          </Link>
        </h3>
        <div className="property-specs">
          <span>
            <BedDouble size={15} />
            {p.bedrooms} dorm.
          </span>
          <span>
            <Bath size={15} />
            {p.bathrooms} baños
          </span>
          <span>{p.usableM2} m² útiles</span>
        </div>
        <div className="property-price">
          <div>
            <strong>
              {number(p.priceUf)} <small>UF</small>
            </strong>
            <span>
              {money(p.priceUf * UF_REFERENCE.value)} <small>aprox.</small>
            </span>
          </div>
          <button
            className={compare ? "card-compare selected" : "card-compare"}
            aria-label={`${compare ? "Retirar" : "Añadir"} ${p.title} en ${p.commune} ${compare ? "del" : "al"} comparador`}
            aria-pressed={compare}
            onClick={() => app.toggleCompare(p.id)}
          >
            <Scale size={17} />
          </button>
        </div>
      </div>
    </article>
  );
}
