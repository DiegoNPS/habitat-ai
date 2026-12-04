"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { House, Scale, ArrowUpRight, Menu, X, UserRound } from "lucide-react";
import { useHabitat } from "./provider";
export function Shell({ children }: { children: React.ReactNode }) {
  const app = useHabitat(),
    path = usePathname(),
    [open, setOpen] = useState(false);
  const nav = [
    ["Explorar", "/"],
    ["Favoritos", "/favoritos"],
    ["Mis solicitudes", "/solicitudes"],
  ];
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="Habitat, inicio">
          <span className="brand-mark">
            <House size={23} strokeWidth={1.6} />
          </span>
          habitat<span className="brand-ai">AI</span>
        </Link>
        <nav
          aria-label="Principal"
          className={open ? "main-nav open" : "main-nav"}
        >
          {nav.map(([name, href]) => (
            <Link
              key={href}
              className={path === href ? "active" : ""}
              href={href}
              onClick={() => setOpen(false)}
            >
              {name}
              {name === "Favoritos" && app.ready && app.favorites.length > 0 ? (
                <span className="nav-count">{app.favorites.length}</span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <Link
            href="/comparar"
            className="compare-header"
            aria-label={`Comparar ${app.comparison.length} propiedades`}
          >
            <Scale size={18} />
            <span>Comparar</span>
            <b>{app.ready ? app.comparison.length : 0}</b>
          </Link>
          <Link href="/acceso" className="account-link">
            <UserRound size={17} />
            <span>{app.user ? "Mi cuenta" : "Acceder"}</span>
          </Link>
          <button
            className="menu-toggle icon-button"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <div className="demo-bar">
        <span className="demo-dot" />
        <strong>Proyecto de demostración</strong>
        <span>Propiedades ficticias. Fotografías referenciales.</span>
        <Link href="/metodologia">
          Datos y metodología <ArrowUpRight size={12} />
        </Link>
      </div>
      <main id="contenido" data-ready={app.ready} tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div>
          <Link href="/" className="brand footer-brand">
            habitat<span className="brand-ai">AI</span>
          </Link>
          <p>Más contexto para tu próxima decisión.</p>
        </div>
        <div>
          <Link href="/metodologia">Metodología y fuentes</Link>
          <Link href="/admin">
            {app.mode === "demo" ? "Laboratorio comercial" : "Administración"}
          </Link>
          <a
            href="https://diegonps-portfolio.vercel.app/"
            target="_blank"
            rel="noreferrer"
          >
            Un proyecto de Diego Peña ↗
          </a>
        </div>
        <p>
          Producto independiente de portafolio. Sin afiliación con Macal ni
          oferta inmobiliaria real.
        </p>
      </footer>
      {app.notice && (
        <div className="toast" role="status">
          {app.notice}
          <button aria-label="Cerrar aviso" onClick={() => app.setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}
      {app.ready && app.comparison.length > 0 && path !== "/comparar" && (
        <div className="compare-dock">
          <Scale size={18} />
          <span>
            {app.comparison.length}{" "}
            {app.comparison.length === 1
              ? "departamento seleccionado"
              : "departamentos seleccionados"}
          </span>
          <Link href="/comparar">
            Comparar <ArrowUpRight size={16} />
          </Link>
        </div>
      )}
    </>
  );
}
