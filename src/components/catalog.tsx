"use client";
import { useMemo, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  SlidersHorizontal,
  Map,
  Grid2X2,
  X,
  Check,
  Box,
  ArrowDown,
  RotateCcw,
} from "lucide-react";
import { COMMUNES, type Filters, type SearchInterpretation } from "@/lib/types";
import { filterProperties } from "@/lib/search";
import { useHabitat } from "./provider";
import { PropertyCard, number } from "./property-card";
const PropertyMap = dynamic(() => import("./property-map"), {
  ssr: false,
  loading: () => (
    <div className="map-loading" role="status">
      Preparando el mapa…
    </div>
  ),
});
const INITIAL: Filters = { status: "available", sort: "relevance" };
const SUGGESTIONS = [
  "2 dormitorios, cerca del Metro y hasta 4.500 UF",
  "En Ñuñoa, con estacionamiento",
  "Acepta mascotas y tiene recorrido 3D",
];
export function Catalog({
  favoritesOnly = false,
}: {
  favoritesOnly?: boolean;
}) {
  const app = useHabitat(),
    [filters, setFilters] = useState<Filters>(INITIAL),
    [prompt, setPrompt] = useState(""),
    [interpretation, setInterpretation] = useState<SearchInterpretation | null>(
      null,
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [view, setView] = useState<"grid" | "map">("grid"),
    [selected, setSelected] = useState<string>(),
    [bounds, setBounds] = useState<{
      west: number;
      east: number;
      south: number;
      north: number;
    } | null>(null);
  const source = favoritesOnly
    ? app.properties.filter((p) => app.favorites.includes(p.id))
    : app.properties;
  const filtered = useMemo(
    () =>
      filterProperties(source, filters).filter(
        (p) =>
          !bounds ||
          (p.longitude >= bounds.west &&
            p.longitude <= bounds.east &&
            p.latitude >= bounds.south &&
            p.latitude <= bounds.north),
      ),
    [source, filters, bounds],
  );
  const feature = app.properties.find((p) => p.hasTour) ?? app.properties[0];
  const applied = Object.entries(filters).filter(
    ([key, value]) =>
      !["sort", "status"].includes(key) &&
      value !== undefined &&
      value !== false &&
      (!Array.isArray(value) || value.length > 0),
  ).length;
  const update = (value: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...value }));
    setBounds(null);
  };
  const reset = () => {
    setFilters(INITIAL);
    setInterpretation(null);
    setPrompt("");
    setBounds(null);
    setError("");
  };
  const search = async (value: string) => {
    if (!value.trim()) {
      setError("Describe lo que buscas o utiliza los filtros.");
      return;
    }
    setPrompt(value);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: value }),
      });
      const result = await response.json();
      if (!response.ok)
        throw Error(result.error || "No se pudo interpretar la búsqueda.");
      setInterpretation(result);
      setFilters({ ...INITIAL, ...result.filters });
      setBounds(null);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "No se pudo interpretar la búsqueda. Puedes utilizar los filtros manuales.",
      );
    } finally {
      setBusy(false);
    }
  };
  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    void search(prompt);
  };
  return (
    <>
      <section
        className={`catalog-intro page-wrap ${favoritesOnly ? "compact" : ""}`}
      >
        <div>
          <p className="eyebrow">
            {favoritesOnly
              ? "TU SELECCIÓN / HABITAT"
              : "SANTIAGO, CHILE / HABITAT"}
          </p>
          <h1>
            {favoritesOnly ? (
              <>
                Espacios que
                <br />
                quieres <em>recordar.</em>
              </>
            ) : (
              <>
                Explora el espacio.
                <br />
                Decide con <em>contexto.</em>
              </>
            )}
          </h1>
          <p>
            {favoritesOnly ? (
              "Tus favoritos, juntos para volver a mirar y comparar."
            ) : (
              <>
                Departamentos, entorno y costos en una sola perspectiva.
                <br className="desktop-only" /> Encuentra lo que importa antes
                de dar el siguiente paso.
              </>
            )}
          </p>
        </div>
        {!favoritesOnly && feature && (
          <Link
            href={`/propiedades/${feature.slug}#recorrido`}
            className="tour-teaser"
          >
            <img
              src="/images/interior-1.jpg"
              width={500}
              height={340}
              alt="Interior referencial para presentar el recorrido de demostración"
            />
            <span className="teaser-overlay">
              <span>
                <Box size={16} />
                Recorrido inmersivo
              </span>
              <strong>
                Antes de visitarlo,
                <br />
                recórrelo.
              </strong>
              <span className="teaser-bottom">
                Departamento de demostración <ArrowUpRight size={20} />
              </span>
            </span>
          </Link>
        )}
      </section>
      <section
        className="page-wrap catalog-workspace"
        aria-label="Explorador de departamentos"
      >
        {!favoritesOnly && (
          <>
            <form className="natural-search" onSubmit={onSearch}>
              <div className="search-mark">
                <Search size={23} />
              </div>
              <label htmlFor="natural-query" className="sr-only">
                Describe el departamento que buscas
              </label>
              <input
                id="natural-query"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                maxLength={2000}
                placeholder="Dos dormitorios, cerca del Metro, hasta 4.500 UF…"
              />
              <button className="button primary" disabled={busy} type="submit">
                {busy ? "Interpretando…" : "Encontrar mi espacio"}
                <ArrowRight size={17} />
              </button>
            </form>
            <div className="search-hints">
              <span>PRUEBA UNA IDEA</span>
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => void search(s)} disabled={busy}>
                  {s}
                  <ArrowUpRight size={11} />
                </button>
              ))}
            </div>
          </>
        )}
        {error && (
          <div className="inline-error" role="alert">
            {error}
            <button onClick={() => setError("")} aria-label="Cerrar error">
              <X size={15} />
            </button>
          </div>
        )}
        {interpretation && (
          <div className="interpretation" aria-live="polite">
            <div>
              <Check size={15} />
              <strong>
                {interpretation.engine === "model"
                  ? "Preferencias interpretadas con IA"
                  : "Preferencias interpretadas localmente"}
              </strong>
              <button onClick={reset}>
                Restablecer <RotateCcw size={12} />
              </button>
            </div>
            <p>
              {interpretation.explanation.length
                ? interpretation.explanation.join(" ")
                : "No se aplicaron filtros automáticamente. Ajusta la búsqueda con los selectores."}
            </p>
            {interpretation.unresolved.length > 0 && (
              <p className="unresolved">
                <strong>Falta precisar:</strong>{" "}
                {interpretation.unresolved.join(" ")}
              </p>
            )}
          </div>
        )}
        <div className="filter-bar">
          <div className="quick-filters">
            <label>
              <span>Comuna</span>
              <select
                aria-label="Filtrar por comuna"
                value={
                  filters.communes?.length === 1 ? filters.communes[0] : ""
                }
                onChange={(e) =>
                  update({
                    communes: e.target.value
                      ? [e.target.value as (typeof COMMUNES)[number]]
                      : undefined,
                  })
                }
              >
                <option value="">Todas las comunas</option>
                {COMMUNES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Dormitorios</span>
              <select
                aria-label="Filtrar por dormitorios"
                value={filters.bedrooms ?? ""}
                onChange={(e) =>
                  update({
                    bedrooms: e.target.value
                      ? Number(e.target.value)
                      : undefined,
                  })
                }
              >
                <option value="">Cualquiera</option>
                {[1, 2, 3].map((n) => (
                  <option value={n} key={n}>
                    {n} {n === 1 ? "dormitorio" : "dormitorios"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Presupuesto</span>
              <select
                aria-label="Precio máximo en UF"
                value={filters.maxUf ?? ""}
                onChange={(e) =>
                  update({
                    maxUf: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              >
                <option value="">Sin máximo</option>
                {[3000, 4500, 6000, 9000, 12000].map((n) => (
                  <option value={n} key={n}>
                    Hasta {number(n)} UF
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <button className="filter-trigger">
                <SlidersHorizontal size={17} />
                Más filtros{applied > 0 && <span>{applied}</span>}
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="dialog-overlay" />
              <Dialog.Content className="filter-dialog">
                <div className="dialog-heading">
                  <div>
                    <p className="eyebrow">AFINA TU BÚSQUEDA</p>
                    <Dialog.Title>Lo que necesitas en tu espacio.</Dialog.Title>
                  </div>
                  <Dialog.Close
                    className="icon-button"
                    aria-label="Cerrar filtros"
                  >
                    <X />
                  </Dialog.Close>
                </div>
                <Dialog.Description>
                  Combina características del catálogo de demostración.
                </Dialog.Description>
                <div className="filter-fields">
                  <label>
                    Superficie útil mínima (m²)
                    <input
                      type="number"
                      min={0}
                      max={300}
                      value={filters.minUsableM2 ?? ""}
                      onChange={(e) =>
                        update({
                          minUsableM2: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        })
                      }
                    />
                  </label>
                  <label>
                    Baños mínimos
                    <select
                      value={filters.minBathrooms ?? ""}
                      onChange={(e) =>
                        update({
                          minBathrooms: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        })
                      }
                    >
                      <option value="">Cualquiera</option>
                      <option value="1">1 baño</option>
                      <option value="2">2 baños</option>
                    </select>
                  </label>
                </div>
                <div className="checkbox-list">
                  {(
                    [
                      ["parking", "Con estacionamiento"],
                      ["storage", "Con bodega"],
                      ["pets", "Acepta mascotas"],
                      ["nearMetro", "Metro a 800 m o menos en línea recta"],
                      ["tourOnly", "Solo con recorrido 3D"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        checked={filters[key] === true}
                        onChange={(e) =>
                          update({ [key]: e.target.checked ? true : undefined })
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                  <label>
                    <input
                      type="checkbox"
                      checked={filters.status === "available"}
                      onChange={(e) =>
                        update({
                          status: e.target.checked ? "available" : undefined,
                        })
                      }
                    />
                    <span>Solo disponibles</span>
                  </label>
                </div>
                <p className="small-muted">
                  Mascotas: atributo ficticio. Metro: distancia directa a un
                  punto OSM desde una ubicación ficticia, sin verificación en
                  terreno.
                </p>
                <div className="dialog-actions">
                  <button className="text-button" onClick={reset}>
                    Limpiar filtros
                  </button>
                  <Dialog.Close className="button primary">
                    Ver {filtered.length} departamentos
                  </Dialog.Close>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
        <div className="results-toolbar">
          <div>
            <h2>
              {favoritesOnly ? "Tus favoritos" : "Departamentos para descubrir"}{" "}
              <span>{filtered.length}</span>
            </h2>
            <p>
              {favoritesOnly
                ? app.mode === "demo"
                  ? "Guardados en este navegador."
                  : "Guardados en tu cuenta."
                : "Inventario de demostración · valores y disponibilidad ilustrativos"}
              {bounds && (
                <>
                  {" "}
                  ·{" "}
                  <button
                    className="text-button"
                    onClick={() => setBounds(null)}
                  >
                    Quitar área del mapa
                  </button>
                </>
              )}
            </p>
          </div>
          <div className="results-actions">
            <label className="sort-control">
              <span>Ordenar</span>
              <select
                aria-label="Ordenar departamentos"
                value={filters.sort ?? "relevance"}
                onChange={(e) =>
                  update({ sort: e.target.value as Filters["sort"] })
                }
              >
                <option value="relevance">Relevancia</option>
                <option value="price-asc">Menor precio</option>
                <option value="price-desc">Mayor precio</option>
                <option value="area-desc">Mayor superficie</option>
                <option value="commune">Comuna</option>
              </select>
            </label>
            <div
              className="view-switch"
              role="group"
              aria-label="Vista del catálogo"
            >
              <button
                aria-label="Vista de tarjetas"
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
              >
                <Grid2X2 size={16} />
              </button>
              <button
                aria-label="Vista de mapa"
                aria-pressed={view === "map"}
                onClick={() => setView("map")}
              >
                <Map size={17} />
                <span>Mapa</span>
              </button>
            </div>
          </div>
        </div>
        <div
          className={`catalog-content ${view === "map" ? "with-map" : ""}`}
          aria-busy={busy}
        >
          {view === "map" && (
            <div className="catalog-map">
              <PropertyMap
                properties={filtered}
                selectedId={selected}
                onSelect={(id) => {
                  setSelected(id);
                  document
                    .getElementById("card-" + id)
                    ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                }}
                onBoundsChange={setBounds}
                showEnvironment
              />
              <div className="map-footnote">
                Ubicaciones ficticias aproximadas · explora el área para
                filtrar.
              </div>
            </div>
          )}
          <div className="property-grid">
            {filtered.map((p, index) => (
              <div
                id={"card-" + p.id}
                key={p.id}
                className={selected === p.id ? "map-selected" : ""}
              >
                <PropertyCard property={p} featured={index < 3} />
              </div>
            ))}
          </div>
          {!filtered.length && (
            <div className="empty-state">
              <Search size={32} />
              <h3>
                {favoritesOnly && !source.length
                  ? "Tu próxima selección empieza aquí."
                  : "Aún no hay un espacio con esa combinación."}
              </h3>
              <p>
                {favoritesOnly && !source.length
                  ? "Guarda departamentos con el corazón para volver a ellos y compararlos."
                  : "Prueba otra comuna, amplía el presupuesto o retira una característica."}
              </p>
              {favoritesOnly && !source.length ? (
                <Link className="button primary" href="/">
                  Explorar departamentos
                  <ArrowRight size={16} />
                </Link>
              ) : (
                <button className="button secondary" onClick={reset}>
                  Restablecer búsqueda
                </button>
              )}
            </div>
          )}
        </div>
        <div className="catalog-note">
          <ArrowDown size={15} />
          <p>
            Conversión CLP calculada con UF ilustrativa de $40.000. Puedes
            cambiarla en cada simulador. Fotos referenciales, sin
            correspondencia con la ubicación.
          </p>
          <Link href="/metodologia">
            Ver supuestos
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </section>
    </>
  );
}
