"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useHabitat } from "./provider";
import { CatalogAnalytics } from "./catalog-analytics";
import { INQUIRY_STATUS } from "./inquiries";
import type { Property, Inquiry } from "@/lib/types";
const NEXT: Record<Inquiry["status"], Inquiry["status"][]> = {
  new: ["contacted", "closed"],
  contacted: ["scheduled", "closed"],
  scheduled: ["closed"],
  closed: [],
};
export function Admin() {
  const app = useHabitat(),
    [id, setId] = useState(app.properties[0].id),
    [price, setPrice] = useState(String(app.properties[0].priceUf)),
    [status, setStatus] = useState<Property["status"]>(
      app.properties[0].status,
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [confirm, setConfirm] = useState(false);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const value = Number(price);
    if (!Number.isFinite(value) || value < 100 || value > 1000000) {
      setError("Ingresa un precio entre 100 y 1.000.000 UF.");
      return;
    }
    setBusy(true);
    try {
      await app.updateProperty(id, { priceUf: value, status });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se guardó el cambio.");
    } finally {
      setBusy(false);
    }
  };
  const transition = async (inquiry: Inquiry, next: Inquiry["status"]) => {
    setBusy(true);
    setError("");
    try {
      await app.updateInquiry(inquiry.id, next);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se actualizó la solicitud.",
      );
    } finally {
      setBusy(false);
    }
  };
  if (!app.ready)
    return (
      <div className="page-wrap content-page" role="status">
        Comprobando acceso…
      </div>
    );
  if (app.mode === "connected" && !app.admin)
    return (
      <div className="page-wrap content-page">
        <h1>Acceso restringido.</h1>
        <p>
          La administración requiere una cuenta con rol asignado por la base de
          datos.
        </p>
        <Link className="button primary" href="/acceso">
          Acceder
        </Link>
      </div>
    );
  return (
    <div className="page-wrap content-page">
      <header className="page-heading">
        <p className="eyebrow">
          {app.mode === "demo"
            ? "LABORATORIO COMERCIAL / SANDBOX LOCAL"
            : "ADMINISTRACIÓN / ACCESO VERIFICADO"}
        </p>
        <h1>
          Del interés al
          <br />
          siguiente <em>paso.</em>
        </h1>
        <p>
          Gestiona el inventario y el estado de las solicitudes.{" "}
          {app.mode === "demo"
            ? "Todos los cambios quedan en este navegador: no alteran un inventario real ni otras visitas a la demo."
            : "Las operaciones se verifican en el servidor y con RLS."}
        </p>
      </header>
      <div className="stats-row">
        <div className="stat-block">
          <strong>{app.properties.length}</strong>
          <span>Departamentos ficticios</span>
        </div>
        <div className="stat-block">
          <strong>
            {app.properties.filter((p) => p.status === "available").length}
          </strong>
          <span>Disponibles en el escenario</span>
        </div>
        <div className="stat-block">
          <strong>{app.inquiries.length}</strong>
          <span>
            Solicitudes registradas
            {app.mode === "demo" ? " localmente" : " (máximo 200)"}
          </span>
        </div>
      </div>
      {error && (
        <p role="alert" className="inline-error">
          {error}
        </p>
      )}
      <div className="admin-layout">
        <section className="panel">
          <h2>Inventario</h2>
          <p className="small-muted">
            Edita una ficha existente. Precio y disponibilidad se reflejan en el
            catálogo.
          </p>
          <form onSubmit={save}>
            <label>
              Departamento
              <select
                value={id}
                onChange={(e) => {
                  const p = app.properties.find(
                    (p) => p.id === e.target.value,
                  )!;
                  setId(p.id);
                  setPrice(String(p.priceUf));
                  setStatus(p.status);
                }}
              >
                {app.properties.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.title} / {p.commune}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Precio en UF
              <input
                type="number"
                min={100}
                max={1000000}
                step={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </label>
            <label>
              Disponibilidad
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as Property["status"])
                }
              >
                <option value="available">Disponible</option>
                <option value="reserved">Reservado</option>
                <option value="sold">Vendido</option>
              </select>
            </label>
            <button className="button primary" disabled={busy}>
              Guardar cambios
            </button>
          </form>
        </section>
        <section className="panel">
          <h2>Seguimiento de solicitudes</h2>
          <p className="small-muted">
            Nueva → Contactada → Agendada → Cerrada. Cerrar no envía correos ni
            modifica la agenda.
          </p>
          {app.inquiries.length ? (
            app.inquiries.map((i) => (
              <div key={i.id} className="notice-panel">
                <strong>
                  {app.properties.find((p) => p.id === i.propertyId)?.title}
                </strong>
                <p className="small-muted">
                  {i.id.slice(0, 8)} / {INQUIRY_STATUS[i.status]} /{" "}
                  {i.kind === "visit" ? "Visita" : "Consulta"}
                </p>
                {i.message && <p>{i.message}</p>}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {NEXT[i.status].map((next) => (
                    <button
                      disabled={busy}
                      className="button secondary"
                      key={next}
                      onClick={() => void transition(i, next)}
                    >
                      Pasar a {INQUIRY_STATUS[next].toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <p className="empty-small">
              Sin solicitudes. Crea una desde una ficha para recorrer este
              flujo.
            </p>
          )}
        </section>
      </div>
      <section className="analytics-section">
        <CatalogAnalytics properties={app.properties} />
      </section>
      {app.mode === "demo" && (
        <div className="notice-panel">
          <strong>Sesión de demostración independiente</strong>
          <p>
            No hay usuarios ni clientes reales en este entorno. Restablecer
            borra favoritos, comparación, solicitudes y cambios locales.
          </p>
          {confirm ? (
            <div>
              <button
                className="button secondary"
                onClick={() => {
                  app.resetDemo();
                  setConfirm(false);
                }}
              >
                Confirmar restablecimiento
              </button>
              <button className="text-button" onClick={() => setConfirm(false)}>
                Cancelar
              </button>
            </div>
          ) : (
            <button className="text-button" onClick={() => setConfirm(true)}>
              Restablecer esta demo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
