"use client";
import Link from "next/link";
import { CalendarDays, ArrowUpRight } from "lucide-react";
import { useHabitat } from "./provider";
import type { Inquiry } from "@/lib/types";
export const INQUIRY_STATUS: Record<Inquiry["status"], string> = {
  new: "Nueva",
  contacted: "Contactada",
  scheduled: "Agendada",
  closed: "Cerrada",
};
export const formatDate = (value: string) =>
  new Intl.DateTimeFormat("es-CL", {
    dateStyle: "medium",
    timeZone: "America/Santiago",
  }).format(new Date(value));
export function Inquiries() {
  const app = useHabitat();
  return (
    <div className="page-wrap content-page">
      <header className="page-heading">
        <p className="eyebrow">TU RECORRIDO / SIGUIENTES PASOS</p>
        <h1>
          Cada consulta,
          <br />
          con su <em>contexto.</em>
        </h1>
        <p>
          {app.mode === "demo"
            ? "Estas solicitudes se guardan solo en este navegador. Los cambios del laboratorio comercial simulan su seguimiento."
            : "Solicitudes de tu cuenta. Ningún registro confirma por sí solo una visita ni un correo enviado."}
        </p>
      </header>
      {!app.ready ? (
        <p role="status">Cargando solicitudes…</p>
      ) : app.mode === "connected" && !app.user ? (
        <div className="notice-panel">
          Inicia sesión para consultar tus solicitudes.{" "}
          <Link href="/acceso" className="text-button">
            Acceder
          </Link>
        </div>
      ) : app.inquiries.length ? (
        <div className="inquiry-list">
          {app.inquiries.map((i) => {
            const p = app.properties.find((p) => p.id === i.propertyId);
            return (
              <article key={i.id} className="inquiry-card">
                <div>
                  <span className="inquiry-meta">
                    {i.kind === "visit" ? "VISITA" : "CONSULTA"} /{" "}
                    {formatDate(i.createdAt)} / REF. {i.id.slice(0, 8)}
                  </span>
                  <h3>
                    <Link href={p ? `/propiedades/${p.slug}` : "/"}>
                      {p?.title ?? "Propiedad"} · {p?.commune}
                      <ArrowUpRight size={15} />
                    </Link>
                  </h3>
                  {i.preferredDate && (
                    <p>
                      Fecha preferida:{" "}
                      {formatDate(i.preferredDate + "T12:00:00-03:00")} (sin
                      confirmación)
                    </p>
                  )}
                  {i.message && <p>{i.message}</p>}
                  <ol className="timeline" aria-label="Historial de estados">
                    {i.events.map((event, index) => (
                      <li key={index}>
                        {INQUIRY_STATUS[event.status]}
                        <small>{formatDate(event.at)}</small>
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <span className="status-tag">{INQUIRY_STATUS[i.status]}</span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <CalendarDays size={34} />
          <h3>Tu próximo paso empieza en una ficha.</h3>
          <p>
            Explora un departamento y registra una visita de demostración o una
            consulta.
          </p>
          <Link className="button primary" href="/">
            Explorar departamentos
            <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}
