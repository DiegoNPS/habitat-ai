"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { browserClient, useHabitat } from "./provider";
export function Access() {
  const app = useHabitat(),
    router = useRouter(),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const login = async (e: FormEvent) => {
    e.preventDefault();
    if (!browserClient) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await browserClient.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      sessionStorage.removeItem("habitat.sandbox");
      await app.refreshSession();
      router.push("/favoritos");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No fue posible iniciar sesión.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="page-wrap content-page">
      <div className="access-layout">
        <div className="access-photo">
          <div>
            <h2>
              Un espacio para
              <br />
              decidir con calma.
            </h2>
            <p>Guarda, compara y sigue tus consultas.</p>
          </div>
        </div>
        <section className="access-form">
          <p className="eyebrow">HABITAT / TU ESPACIO</p>
          <h1>{app.user ? "Tu cuenta." : "Vuelve a tu selección."}</h1>
          {app.user ? (
            <>
              <p>Sesión iniciada como {app.user.email}.</p>
              <button
                className="button secondary"
                onClick={async () => {
                  await browserClient?.auth.signOut();
                  await app.refreshSession();
                }}
              >
                Cerrar sesión
              </button>
            </>
          ) : browserClient ? (
            <form onSubmit={login}>
              <label>
                Correo electrónico
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                Contraseña
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button className="button primary" disabled={busy}>
                {busy ? "Comprobando…" : "Iniciar sesión"}
                <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <>
              <p>
                La demo pública está lista para explorar sin crear una cuenta.
                Tus favoritos y solicitudes se guardan en este navegador.
              </p>
              <div className="notice-panel">
                Autenticación remota pendiente: el proyecto Supabase
                independiente no pudo crearse dentro de la cuota gratuita. No se
                usan bases de otros proyectos.
              </div>
            </>
          )}
          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button primary"
            onClick={() => {
              app.enterDemo();
              router.push("/");
            }}
          >
            Explorar la demo
            <ArrowRight size={16} />
          </button>
          <p className="small-muted">
            No ingreses datos personales en el escenario de demostración. No se
            generan reservas ni comunicaciones reales.
          </p>
        </section>
      </div>
    </div>
  );
}
