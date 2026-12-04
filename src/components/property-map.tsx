"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { POINTS_OF_INTEREST } from "@/lib/data";
import type { Property } from "@/lib/types";
import styles from "./property-map.module.css";

export interface PropertyMapProps {
  properties: Property[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  onBoundsChange?: (bounds: {
    west: number;
    east: number;
    south: number;
    north: number;
  }) => void;
  showEnvironment?: boolean;
}
const uf = (n: number) =>
  `${new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 }).format(n)} UF`;

export default function PropertyMap({
  properties,
  selectedId,
  onSelect,
  onBoundsChange,
  showEnvironment = false,
}: PropertyMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const poiMarkers = useRef<Marker[]>([]);
  const selectRef = useRef(onSelect);
  const propertiesRef = useRef(properties);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const [tileError, setTileError] = useState(false);
  const [mapZoom, setMapZoom] = useState(11);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    propertiesRef.current = properties;
  }, [properties]);
  const fit = useCallback(() => {
    const map = mapRef.current,
      list = propertiesRef.current;
    if (!map || !list.length) return;
    const bounds = new maplibregl.LngLatBounds();
    list.forEach((p) => bounds.extend([p.longitude, p.latitude]));
    map.fitBounds(bounds, { padding: 55, maxZoom: 14, duration: 0 });
  }, []);
  useEffect(() => {
    if (!container.current) return;
    let map: MapLibreMap | undefined,
      resize: ResizeObserver | undefined,
      disposed = false;
    try {
      // Next bundles the library separately; serve its module worker from the
      // same origin instead of resolving it relative to a generated chunk.
      maplibregl.setWorkerUrl("/vendor/maplibre/maplibre-gl-worker.mjs");
      map = new maplibregl.Map({
        container: container.current,
        center: [-70.61, -33.46],
        zoom: 11,
        attributionControl: { compact: true },
        maxZoom: 18,
        minZoom: 8,
        style: {
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution:
                '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
              maxzoom: 19,
            },
          },
          layers: [{ id: "osm", type: "raster", source: "osm" }],
        },
      });
      mapRef.current = map;
      map.addControl(
        new maplibregl.NavigationControl({ showCompass: true }),
        "top-right",
      );
      map.on("load", () => {
        setStatus("ready");
        fit();
      });
      map.on("error", () => setTileError(true));
      map.on("zoomend", () => setMapZoom(map?.getZoom() ?? 11));
      map
        .getCanvas()
        .setAttribute(
          "aria-label",
          "Mapa interactivo de departamentos ficticios en Santiago",
        );
      map.getCanvas().addEventListener(
        "webglcontextlost",
        () => {
          setStatus("failed");
        },
        { once: true },
      );
      resize = new ResizeObserver(() => map?.resize());
      resize.observe(container.current);
    } catch {
      queueMicrotask(() => {
        if (!disposed) setStatus("failed");
      });
    }
    return () => {
      disposed = true;
      resize?.disconnect();
      popupRef.current?.remove();
      popupRef.current = null;
      markers.current.forEach((m) => m.remove());
      poiMarkers.current.forEach((m) => m.remove());
      markers.current = [];
      poiMarkers.current = [];
      map?.remove();
      mapRef.current = null;
    };
  }, [attempt, fit]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    markers.current.forEach((m) => m.remove());
    markers.current = [];
    const grouped = new Set<string>();
    for (const property of properties) {
      const group =
        mapZoom < 14
          ? properties.filter((p) => p.commune === property.commune)
          : [property];
      if (group.length > 1) {
        if (grouped.has(property.commune)) continue;
        grouped.add(property.commune);
        const button = document.createElement("button");
        button.type = "button";
        button.className = `${styles.marker} ${styles.cluster}`;
        button.textContent = String(group.length);
        button.setAttribute(
          "aria-label",
          `Ver ${group.length} departamentos en ${property.commune}`,
        );
        button.title = `${group.length} departamentos en ${property.commune}: acercar`;
        button.addEventListener("click", () => {
          const bounds = new maplibregl.LngLatBounds();
          group.forEach((p) => bounds.extend([p.longitude, p.latitude]));
          map.fitBounds(bounds, { padding: 75, maxZoom: 16, duration: 0 });
        });
        markers.current.push(
          new maplibregl.Marker({ element: button })
            .setLngLat([
              group.reduce((n, p) => n + p.longitude, 0) / group.length,
              group.reduce((n, p) => n + p.latitude, 0) / group.length,
            ])
            .addTo(map),
        );
        continue;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.className = styles.marker;
      button.textContent = uf(property.priceUf);
      button.setAttribute(
        "aria-label",
        `Ver ${property.title} en ${property.commune}`,
      );
      button.setAttribute("aria-pressed", String(property.id === selectedId));
      button.dataset.property = property.id;
      const show = (event: MouseEvent) => {
        event.stopPropagation();
        selectRef.current?.(property.id);
        popupRef.current?.remove();
        const panel = document.createElement("div");
        panel.className = styles.popup;
        const title = document.createElement("strong");
        title.textContent = property.title;
        const price = document.createElement("p");
        price.textContent = `${uf(property.priceUf)} · ${property.usableM2} m² · ${property.bedrooms} dormitorios`;
        const location = document.createElement("p");
        location.textContent = `${property.commune} · ubicación ficticia aproximada`;
        panel.append(title, price, location);
        popupRef.current = new maplibregl.Popup({
          offset: 22,
          closeButton: true,
          maxWidth: "280px",
        })
          .setLngLat([property.longitude, property.latitude])
          .setDOMContent(panel)
          .addTo(map);
      };
      button.addEventListener("click", show);
      markers.current.push(
        new maplibregl.Marker({ element: button, anchor: "bottom" })
          .setLngLat([property.longitude, property.latitude])
          .addTo(map),
      );
    }
    return () => {
      markers.current.forEach((m) => m.remove());
      markers.current = [];
    };
  }, [properties, selectedId, status, mapZoom]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    poiMarkers.current.forEach((m) => m.remove());
    poiMarkers.current = [];
    if (showEnvironment)
      for (const poi of POINTS_OF_INTEREST) {
        const element = document.createElement("button");
        element.type = "button";
        element.className = styles.poi;
        const synthetic = poi.provenance === "synthetic";
        element.textContent =
          poi.category === "park" ? "♧" : poi.category === "metro" ? "M" : "•";
        element.setAttribute(
          "aria-label",
          `${poi.name}, ${synthetic ? "ejemplo ficticio" : "fuente OpenStreetMap, sin verificación en terreno"}`,
        );
        element.addEventListener("click", (event) => {
          event.stopPropagation();
          popupRef.current?.remove();
          const panel = document.createElement("div");
          panel.className = styles.popup;
          const title = document.createElement("strong");
          title.textContent = poi.name;
          const origin = document.createElement("p");
          origin.textContent = `${synthetic ? "Punto sintético de demostración." : "Registro de OpenStreetMap; sin verificación en terreno."} Fuente: ${poi.source}`;
          panel.append(title, origin);
          popupRef.current = new maplibregl.Popup({
            offset: 20,
            maxWidth: "300px",
          })
            .setLngLat([poi.longitude, poi.latitude])
            .setDOMContent(panel)
            .addTo(map);
        });
        poiMarkers.current.push(
          new maplibregl.Marker({ element })
            .setLngLat([poi.longitude, poi.latitude])
            .addTo(map),
        );
      }
    return () => {
      poiMarkers.current.forEach((m) => m.remove());
      poiMarkers.current = [];
    };
  }, [showEnvironment, status]);
  const searchArea = () => {
    const map = mapRef.current;
    if (!map || !onBoundsChange) return;
    const b = map.getBounds();
    onBoundsChange({
      west: b.getWest(),
      east: b.getEast(),
      south: b.getSouth(),
      north: b.getNorth(),
    });
  };
  return (
    <section
      className={styles.wrapper}
      aria-label="Mapa de propiedades"
      data-testid="property-map"
    >
      <div className={styles.toolbar}>
        <div>
          <strong>Encuentra tu lugar</strong>
          <span>Ubicaciones ficticias · Santiago</span>
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            onClick={fit}
            disabled={status !== "ready" || !properties.length}
          >
            Ver todas
          </button>
          {onBoundsChange && (
            <button
              type="button"
              onClick={searchArea}
              disabled={status !== "ready"}
            >
              Buscar en esta zona
            </button>
          )}
        </div>
      </div>
      <div className={styles.mapFrame}>
        <div
          ref={container}
          className={styles.map}
          hidden={status === "failed"}
        />
        {status === "loading" && (
          <div className={styles.message} role="status">
            Cargando mapa de Santiago…
          </div>
        )}
        {status === "failed" && (
          <div className={styles.failure} role="status">
            <strong>El mapa no está disponible en este dispositivo.</strong>
            <p>Puedes seleccionar las propiedades en la lista.</p>
            <button
              type="button"
              onClick={() => {
                setTileError(false);
                setStatus("loading");
                setAttempt((n) => n + 1);
              }}
            >
              Reintentar mapa
            </button>
          </div>
        )}
        {tileError && status !== "failed" && (
          <div className={styles.tileWarning} role="status">
            No se pudo cargar parte del mapa base. Las ubicaciones son
            aproximadas; usa también la lista de propiedades.
            <button
              type="button"
              onClick={() => {
                setTileError(false);
                setStatus("loading");
                setAttempt((n) => n + 1);
              }}
            >
              Reintentar mapa base
            </button>
          </div>
        )}
      </div>
      <div className={styles.legend}>
        <span>
          <i /> Departamentos de demostración
        </span>
        {showEnvironment && (
          <span>
            Entorno: OpenStreetMap, sin verificación en terreno. Distancias
            directas, no rutas. Los ejemplos ficticios se etiquetan por
            separado.
          </span>
        )}
        <span>{properties.length} propiedades</span>
      </div>
      <details
        className={styles.list}
        open={status === "failed" || tileError ? true : undefined}
      >
        <summary>Seleccionar desde la lista de propiedades</summary>
        <div className={styles.propertyList}>
          {properties.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === selectedId}
              onClick={() => onSelect?.(p.id)}
            >
              <span>
                {p.title}
                <small>
                  {p.commune} · {p.usableM2} m²
                </small>
              </span>
              <strong>{uf(p.priceUf)}</strong>
            </button>
          ))}
          {!properties.length && (
            <p>
              No hay propiedades con estos filtros. Amplía la búsqueda para ver
              más opciones.
            </p>
          )}
        </div>
      </details>
      {showEnvironment && (
        <details className={styles.list}>
          <summary>Procedencia de los puntos de entorno</summary>
          <p className={styles.sourceNote}>
            Muestra cartográfica de OpenStreetMap. No implica verificación en
            terreno ni un inventario exhaustivo; la falta de puntos no demuestra
            ausencia de servicios.
          </p>
          <ul className={styles.sources}>
            {POINTS_OF_INTEREST.map((p) => (
              <li key={p.id}>
                <strong>{p.name}</strong> ·{" "}
                {p.provenance === "synthetic" ? "Ficticio" : "Registro OSM"}
                <br />
                {p.source}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
