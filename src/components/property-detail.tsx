"use client";
import { useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Heart,
  Scale,
  BedDouble,
  Bath,
  CarFront,
  Package,
  Compass,
  Move,
  Box,
  MapPin,
  Check,
  CalendarDays,
  X,
  ArrowRight,
  MessageCircle,
  Search,
} from "lucide-react";
import type { Property, Inquiry, PointOfInterest } from "@/lib/types";
import { POINTS_OF_INTEREST, UF_REFERENCE } from "@/lib/data";
import { nearbyPoints } from "@/lib/geo";
import { propertyInsights } from "@/lib/search";
import { useHabitat } from "./provider";
import { money, number, PropertyCard } from "./property-card";
import { MortgageCalculator } from "./mortgage-calculator";
const ApartmentTour = dynamic(() => import("./tour/ApartmentTour"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading" role="status">
      Cargando el recorrido 3D…
    </div>
  ),
});
const PropertyMap = dynamic(() => import("./property-map"), {
  ssr: false,
  loading: () => (
    <div className="map-loading" role="status">
      Preparando el entorno…
    </div>
  ),
});
const STATUS = {
  available: "Disponible",
  reserved: "Reservado",
  sold: "Vendido",
};
const CATEGORIES: { value: PointOfInterest["category"]; label: string }[] = [
  { value: "metro", label: "Metro" },
  { value: "supermarket", label: "Supermercados" },
  { value: "park", label: "Parques" },
  { value: "hospital", label: "Salud" },
  { value: "school", label: "Colegios" },
];
function factAnswer(p: Property, question: string) {
  const q = question
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (/mascot|perro|gato/.test(q))
    return p.petsAllowed === null
      ? "La política de mascotas no está informada en esta ficha."
      : p.petsAllowed
        ? "La ficha de demostración indica que acepta mascotas. Es un atributo ficticio, no una regla verificada de un edificio."
        : "La ficha de demostración indica que no acepta mascotas.";
  if (/gasto|costo|mensual|comun/.test(q))
    return `Los gastos comunes supuestos son ${money(p.commonExpensesClp)} al mes. El simulador permite sumar dividendo, seguros y otros costos con tus propios supuestos.`;
  if (/metro|conect|cerca|distancia/.test(q))
    return p.metroDistanceM === null
      ? "No hay una distancia calculada al Metro para esta ubicación."
      : `La distancia directa desde la ubicación ficticia al punto Metro más cercano del snapshot OSM es ${number(p.metroDistanceM)} m. No es una ruta ni un tiempo de viaje.`;
  if (/dorm|bano|superficie|tamano|metro cuadrado/.test(q))
    return `La ficha declara ${p.bedrooms} dormitorios, ${p.bathrooms} baños, ${p.usableM2} m² útiles y ${p.totalM2} m² totales. Son dimensiones de demostración.`;
  if (/precio|vale|cuesta|uf/.test(q))
    return `El precio ficticio es ${number(p.priceUf)} UF, equivalente a ${money(p.priceUf * UF_REFERENCE.value)} con la UF ilustrativa de ${money(UF_REFERENCE.value)}. No es una oferta comercial.`;
  if (/estacion|bodega/.test(q))
    return `Esta ficha incluye ${p.parking} estacionamientos y ${p.storage} bodegas como atributos de demostración.`;
  return "No tengo un dato confirmado en la ficha para responder eso. Puedes revisar las características o registrar una consulta de demostración. No se infiere información que no está en el catálogo.";
}
export function PropertyDetail({ property: original }: { property: Property }) {
  const app = useHabitat(),
    p = app.properties.find((x) => x.id === original.id) ?? original;
  const [photo, setPhoto] = useState(p.image),
    [tour, setTour] = useState(false),
    [map, setMap] = useState(false),
    [poiCategory, setPoiCategory] =
      useState<PointOfInterest["category"]>("metro");
  const [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState(""),
    [kind, setKind] = useState<Inquiry["kind"]>("visit"),
    [preferredDate, setPreferredDate] = useState(""),
    [message, setMessage] = useState(""),
    [submitted, setSubmitted] = useState(""),
    [requestError, setRequestError] = useState(""),
    [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const nearby = nearbyPoints(p, POINTS_OF_INTEREST)
    .filter((x) => x.category === poiCategory)
    .slice(0, 5);
  const insights = propertyInsights(p, app.properties);
  const peers = app.properties
    .filter((x) => x.id !== p.id && x.commune === p.commune)
    .slice(0, 2);
  const openInquiry = (value: Inquiry["kind"]) => {
    setKind(value);
    setSubmitted("");
    setRequestError("");
    dialog.current?.showModal();
  };
  const send = async (e: FormEvent) => {
    e.preventDefault();
    setRequestError("");
    if (p.status !== "available") {
      setRequestError(
        "Esta propiedad no está disponible para nuevas solicitudes.",
      );
      return;
    }
    if (
      kind === "visit" &&
      (!preferredDate ||
        preferredDate <
          new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Santiago",
          }).format(new Date()))
    ) {
      setRequestError("Elige una fecha de hoy en adelante.");
      return;
    }
    setBusy(true);
    try {
      const id = await app.submitInquiry({
        propertyId: p.id,
        kind,
        preferredDate: kind === "visit" ? preferredDate : null,
        message,
      });
      setSubmitted(id);
    } catch (e) {
      setRequestError(
        e instanceof Error ? e.message : "No se guardó la solicitud.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="page-wrap property-page">
        <div className="breadcrumb">
          <Link href="/">
            <ArrowLeft size={15} />
            Explorar departamentos
          </Link>
          <span>/</span>
          <span>{p.commune}</span>
        </div>
        <div className="property-page-heading">
          <div>
            <p className="eyebrow">
              {p.commune.toUpperCase()} / {p.neighborhood.toUpperCase()}
            </p>
            <h1>
              {p.title}
              <span>en {p.commune}.</span>
            </h1>
            <p>
              <MapPin size={14} />
              {p.addressLabel}
            </p>
          </div>
          <div className="property-tools">
            <button
              className="button secondary"
              aria-pressed={app.favorites.includes(p.id)}
              onClick={() => void app.toggleFavorite(p.id)}
            >
              <Heart
                size={16}
                fill={app.favorites.includes(p.id) ? "currentColor" : "none"}
              />
              {app.favorites.includes(p.id) ? "Guardado" : "Guardar"}
            </button>
            <button
              className="button secondary"
              aria-pressed={app.comparison.includes(p.id)}
              onClick={() => app.toggleCompare(p.id)}
            >
              <Scale size={16} />
              {app.comparison.includes(p.id) ? "En comparación" : "Comparar"}
            </button>
          </div>
        </div>
        <div className="property-gallery">
          <div className="gallery-main">
            <img
              src={photo}
              alt={`Interior referencial: ${p.title}`}
              width={1400}
              height={930}
            />
            <span>Fotografía referencial · propiedad ficticia</span>
            {p.hasTour && (
              <button
                onClick={() => {
                  setTour(true);
                  document
                    .getElementById("recorrido")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <Box size={17} />
                Explorar en 3D
                <ArrowUpRight size={17} />
              </button>
            )}
          </div>
          <div className="gallery-thumbs">
            {p.gallery.map((src, i) => (
              <button
                key={src}
                onClick={() => setPhoto(src)}
                aria-pressed={photo === src}
                aria-label={`Ver fotografía referencial ${i + 1}`}
              >
                <img
                  src={src}
                  alt={`Vista referencial ${i + 1} del interior`}
                  width={500}
                  height={330}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="detail-layout">
          <div className="detail-main">
            <nav className="detail-nav" aria-label="Secciones de la propiedad">
              <a href="#resumen">El espacio</a>
              <a href="#entorno">El entorno</a>
              {p.hasTour && <a href="#recorrido">Recorrido 3D</a>}
              <a href="#costos">Simular compra</a>
            </nav>
            <section id="resumen" className="detail-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">CONOCE LO ESENCIAL</p>
                  <h2>Un espacio, todos sus detalles.</h2>
                </div>
                <span className={`availability ${p.status}`}>
                  <i />
                  {STATUS[p.status]}
                </span>
              </div>
              <div className="feature-grid">
                {[
                  [BedDouble, `${p.bedrooms} dormitorios`],
                  [Bath, `${p.bathrooms} baños`],
                  [Move, `${p.usableM2} m² útiles`],
                  [CarFront, `${p.parking} estacionamientos`],
                  [Package, `${p.storage} bodegas`],
                  [Compass, p.orientation],
                ].map(([Icon, label], index) => {
                  const FeatureIcon = Icon as typeof BedDouble;
                  return (
                    <div key={index}>
                      <FeatureIcon size={23} strokeWidth={1.4} />
                      <span>{String(label)}</span>
                    </div>
                  );
                })}
              </div>
              <dl className="attribute-list">
                <div>
                  <dt>Superficie total</dt>
                  <dd>{p.totalM2} m²</dd>
                </div>
                <div>
                  <dt>Terraza / diferencia de superficie</dt>
                  <dd>{p.totalM2 - p.usableM2} m²</dd>
                </div>
                <div>
                  <dt>Año de construcción supuesto</dt>
                  <dd>{p.builtYear}</dd>
                </div>
                <div>
                  <dt>Estado de conservación</dt>
                  <dd>{p.condition}</dd>
                </div>
                <div>
                  <dt>Piso</dt>
                  <dd>{p.floor}</dd>
                </div>
                <div>
                  <dt>Mascotas</dt>
                  <dd>
                    {p.petsAllowed === null
                      ? "No informado"
                      : p.petsAllowed
                        ? "Sí, según ficha demo"
                        : "No, según ficha demo"}
                  </dd>
                </div>
                <div>
                  <dt>Gastos comunes supuestos</dt>
                  <dd>{money(p.commonExpensesClp)} / mes</dd>
                </div>
              </dl>
              <p className="detail-description">{p.description}</p>
              <div className="amenities">
                {p.amenities.map((a) => (
                  <span key={a}>
                    <Check size={14} />
                    {a}
                  </span>
                ))}
              </div>
            </section>
            <section className="insights-section detail-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">UNA MIRADA CON CONTEXTO</p>
                  <h2>Lo favorable. Lo que conviene mirar.</h2>
                </div>
              </div>
              <div className="insight-columns">
                <div>
                  <h3>Para tener en cuenta a favor</h3>
                  {insights.advantages.map((x) => (
                    <p key={x}>
                      <Check size={15} />
                      {x}
                    </p>
                  ))}
                </div>
                <div>
                  <h3>Aspectos por revisar</h3>
                  {insights.tradeoffs.map((x) => (
                    <p key={x}>
                      <Search size={15} />
                      {x}
                    </p>
                  ))}
                </div>
              </div>
              <p className="small-muted">
                Lectura basada en atributos del catálogo ficticio; no es una
                recomendación de inversión ni una inspección del inmueble.
              </p>
            </section>
            <section id="entorno" className="detail-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">MÁS ALLÁ DE LA PUERTA</p>
                  <h2>El entorno también cuenta.</h2>
                  <p>Datos OSM alrededor de una ubicación ficticia.</p>
                </div>
                <button
                  className="button secondary"
                  onClick={() => setMap(!map)}
                >
                  <MapPin size={16} />
                  {map ? "Ocultar mapa" : "Explorar mapa"}
                </button>
              </div>
              {map && (
                <div className="detail-map">
                  <PropertyMap
                    properties={[p]}
                    selectedId={p.id}
                    showEnvironment
                  />
                </div>
              )}
              <div
                className="poi-tabs"
                role="group"
                aria-label="Tipo de lugar cercano"
              >
                {CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    aria-pressed={poiCategory === c.value}
                    onClick={() => setPoiCategory(c.value)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="poi-list">
                {nearby.length ? (
                  nearby.map((point) => (
                    <a
                      key={point.id}
                      href={
                        point.source.match(
                          /https:\/\/www\.openstreetmap\.org\/(?:node|way|relation)\/\d+/,
                        )?.[0]
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>
                        <strong>{point.name}</strong>
                        <small>Fuente OSM · sin verificación en terreno</small>
                      </span>
                      <span>
                        {number(point.distanceM)} m<ArrowUpRight size={13} />
                      </span>
                    </a>
                  ))
                ) : (
                  <p className="empty-small">
                    No hay puntos de esta categoría en la muestra descargada. No
                    significa que no existan en el barrio.
                  </p>
                )}
              </div>
              <p className="small-muted">
                Distancia en línea recta calculada con Haversine. No representa
                ruta, accesibilidad ni tiempo de viaje. Fuente incompleta y
                susceptible a cambios.
              </p>
            </section>
            {p.hasTour && (
              <section id="recorrido" className="detail-section">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">ENTRA EN EL ESPACIO</p>
                    <h2>Tu primera visita, desde aquí.</h2>
                    <p>
                      Modelo 3D propio de demostración, no escaneo de una
                      propiedad real.
                    </p>
                  </div>
                </div>
                {tour ? (
                  <ApartmentTour />
                ) : (
                  <div className="tour-cover">
                    <img
                      src="/images/interior-1.jpg"
                      alt="Imagen referencial de presentación; el recorrido carga un modelo 3D independiente"
                      width={1200}
                      height={700}
                    />
                    <div>
                      <Box size={35} />
                      <h3>Camina por el departamento.</h3>
                      <p>
                        Dos dormitorios, espacios conectados y un plano
                        interactivo.
                      </p>
                      <button
                        className="button light"
                        onClick={() => setTour(true)}
                      >
                        Iniciar recorrido 3D
                        <ArrowRight size={17} />
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}
            <section className="fact-assistant detail-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">RESPUESTAS CON RESPALDO</p>
                  <h2>Pregúntale a esta ficha.</h2>
                  <p>
                    Consulta contextual basada en datos conocidos, sin inventar
                    respuestas.
                  </p>
                </div>
                <MessageCircle size={26} />
              </div>
              <div className="fact-suggestions">
                {[
                  "¿Acepta mascotas?",
                  "¿Cuáles son los gastos comunes?",
                  "¿Qué tan cerca está del Metro?",
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => {
                      setQuestion(q);
                      setAnswer(factAnswer(p, q));
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (question.trim()) setAnswer(factAnswer(p, question));
                }}
              >
                <label className="sr-only" htmlFor="property-question">
                  Pregunta sobre esta propiedad
                </label>
                <input
                  id="property-question"
                  maxLength={500}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Pregunta por sus características…"
                />
                <button
                  className="icon-button"
                  aria-label="Consultar la ficha"
                  type="submit"
                >
                  <ArrowRight size={19} />
                </button>
              </form>
              {answer && (
                <p className="fact-answer" role="status">
                  {answer}
                </p>
              )}
              <span className="small-muted">
                Asistente de consulta local · usa únicamente información de la
                ficha.
              </span>
            </section>
          </div>
          <aside className="purchase-panel">
            <span className="eyebrow">PRECIO DE DEMOSTRACIÓN</span>
            <strong>
              {number(p.priceUf)} <span>UF</span>
            </strong>
            <p>{money(p.priceUf * UF_REFERENCE.value)} aprox.</p>
            <span className="price-per-m2">
              {number(p.priceUf / p.usableM2, 1)} UF / m² útil
            </span>
            <div className="purchase-line">
              <span>Gastos comunes supuestos</span>
              <b>{money(p.commonExpensesClp)}</b>
            </div>
            <button
              className="button primary"
              onClick={() => openInquiry("visit")}
              disabled={p.status !== "available"}
            >
              <CalendarDays size={17} />
              Solicitar visita de demo
            </button>
            <button
              className="button secondary"
              onClick={() => openInquiry("information")}
              disabled={p.status !== "available"}
            >
              Hacer una consulta
              <ArrowUpRight size={16} />
            </button>
            <a href="#costos" className="text-button">
              Simular financiamiento
              <ArrowRight size={14} />
            </a>
            <p className="purchase-note">
              Sin oferta ni agenda real.{" "}
              {app.mode === "demo"
                ? "Las solicitudes se guardan en este navegador."
                : "Las solicitudes requieren sesión y se registran en tu cuenta."}
            </p>
            <div className="agent-signature">
              <span>H</span>
              <div>
                Habitat / Proyecto independiente
                <small>Información antes que promesas.</small>
              </div>
            </div>
          </aside>
        </div>
        <section id="costos" className="detail-section cost-section">
          <MortgageCalculator key={`${p.id}-${p.priceUf}`} property={p} />
        </section>
        {peers.length > 0 && (
          <section className="related-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">AMPLÍA LA PERSPECTIVA</p>
                <h2>Otros espacios en {p.commune}.</h2>
              </div>
              <Link href="/" className="text-button">
                Volver al catálogo
                <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="related-grid">
              {peers.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </section>
        )}
      </div>
      <dialog
        ref={dialog}
        className="inquiry-dialog"
        aria-labelledby="inquiry-title"
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">
              {app.mode === "demo"
                ? "SOLICITUD LOCAL DE DEMOSTRACIÓN"
                : "SOLICITUD EN TU CUENTA"}
            </p>
            <h2 id="inquiry-title">
              {submitted
                ? "Tu solicitud quedó registrada."
                : kind === "visit"
                  ? "Conoce el siguiente paso."
                  : "Resuelve lo que falta."}
            </h2>
          </div>
          <button
            className="icon-button"
            aria-label="Cerrar solicitud"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {submitted ? (
          <div className="request-success">
            <Check size={38} />
            <p>
              {app.mode === "demo"
                ? "Guardada únicamente en este navegador. No se enviaron correos ni se confirmó una visita real."
                : "Guardada en tu cuenta. El registro no confirma una visita ni el envío de correo."}
            </p>
            <p className="small-muted">Referencia: {submitted.slice(0, 8)}</p>
            <Link
              href="/solicitudes"
              className="button primary"
              onClick={() => dialog.current?.close()}
            >
              Consultar mis solicitudes
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <form onSubmit={send}>
            <p className="inquiry-property">
              {p.title} / {p.commune} · {number(p.priceUf)} UF
            </p>
            {kind === "visit" && (
              <label>
                Fecha preferida
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  min={new Intl.DateTimeFormat("en-CA", {
                    timeZone: "America/Santiago",
                  }).format(new Date())}
                />
              </label>
            )}
            <label>
              ¿Qué te gustaría consultar?
              <textarea
                rows={4}
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Por ejemplo: quiero revisar la distribución de los espacios."
              />
            </label>
            <p className="small-muted">
              {app.mode === "demo"
                ? "No ingreses datos personales. Esta demo no contacta vendedores ni reserva horas reales."
                : "Los datos se guardarán asociados a tu cuenta, bajo políticas de acceso por usuario."}
            </p>
            {requestError && (
              <div className="inline-error" role="alert">
                {requestError}
              </div>
            )}
            <button type="submit" className="button primary" disabled={busy}>
              {busy ? "Guardando…" : "Guardar solicitud"}
              <ArrowRight size={16} />
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
