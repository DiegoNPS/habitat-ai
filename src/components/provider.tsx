"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createBrowserClient } from "@supabase/ssr";
import { PROPERTIES } from "@/lib/data";
import type { Inquiry, Property } from "@/lib/types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const browserClient = url && key ? createBrowserClient(url, key) : null;
const STORAGE_KEY = "habitat-ai.demo.v1";
interface SavedState {
  favorites: string[];
  comparison: string[];
  inquiries: Inquiry[];
  overrides: Record<string, Partial<Pick<Property, "priceUf" | "status">>>;
}
const EMPTY: SavedState = {
  favorites: [],
  comparison: [],
  inquiries: [],
  overrides: {},
};
interface AppState extends SavedState {
  ready: boolean;
  mode: "demo" | "connected";
  user: { id: string; email?: string } | null;
  admin: boolean;
  notice: string;
  properties: Property[];
  setNotice: (message: string) => void;
  toggleFavorite: (id: string) => Promise<void>;
  toggleCompare: (id: string) => void;
  submitInquiry: (
    input: Pick<Inquiry, "propertyId" | "kind" | "preferredDate" | "message">,
  ) => Promise<string>;
  updateInquiry: (id: string, status: Inquiry["status"]) => Promise<void>;
  updateProperty: (
    id: string,
    changes: Partial<Pick<Property, "priceUf" | "status">>,
  ) => Promise<void>;
  resetDemo: () => void;
  enterDemo: () => void;
  refreshSession: () => Promise<void>;
}
const Context = createContext<AppState | null>(null);
async function api(path: string, method = "GET", body?: unknown) {
  const session = browserClient ? await browserClient.auth.getSession() : null;
  const response = await fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(session?.data.session?.access_token
        ? { Authorization: `Bearer ${session.data.session.access_token}` }
        : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  if (!response.ok)
    throw Error(result.error || "No se pudo completar la acción.");
  return result;
}
function readDemo(): SavedState {
  try {
    const x = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!x || typeof x !== "object") return EMPTY;
    return {
      favorites: Array.isArray(x.favorites)
        ? x.favorites.filter((id: unknown) =>
            PROPERTIES.some((p) => p.id === id),
          )
        : [],
      comparison: Array.isArray(x.comparison)
        ? x.comparison
            .filter((id: unknown) => PROPERTIES.some((p) => p.id === id))
            .slice(0, 3)
        : [],
      inquiries: Array.isArray(x.inquiries)
        ? x.inquiries.filter(
            (i: Inquiry) =>
              i &&
              typeof i.id === "string" &&
              PROPERTIES.some((p) => p.id === i.propertyId) &&
              Array.isArray(i.events),
          )
        : [],
      overrides:
        x.overrides && typeof x.overrides === "object" ? x.overrides : {},
    };
  } catch {
    return EMPTY;
  }
}
export function Provider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<SavedState>(EMPTY),
    [ready, setReady] = useState(false),
    [mode, setMode] = useState<"demo" | "connected">(
      browserClient ? "connected" : "demo",
    );
  const [user, setUser] = useState<AppState["user"]>(null),
    [admin, setAdmin] = useState(false),
    [notice, setNotice] = useState("");
  const [remoteProperties, setRemoteProperties] =
    useState<Property[]>(PROPERTIES);
  const refreshSession = useCallback(async () => {
    if (!browserClient || sessionStorage.getItem("habitat.sandbox") === "1") {
      setMode("demo");
      setUser(null);
      setAdmin(false);
      setSaved(readDemo());
      setReady(true);
      return;
    }
    setMode("connected");
    try {
      const session = await api("/api/session");
      setUser(session.user);
      setAdmin(session.admin === true);
      const inventory = await api("/api/properties");
      setRemoteProperties(inventory.data);
      if (session.user) {
        const [fav, inq] = await Promise.all([
          api("/api/favorites"),
          api(session.admin ? "/api/admin/inquiries" : "/api/inquiries"),
        ]);
        setSaved((current) => ({
          favorites: fav.data,
          comparison: current.comparison,
          inquiries: inq.data,
          overrides: {},
        }));
      } else setSaved(EMPTY);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No fue posible cargar tu cuenta.",
      );
      setSaved(EMPTY);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    const initial = setTimeout(() => void refreshSession(), 0);
    const subscription = browserClient?.auth.onAuthStateChange(() => {
      setTimeout(() => void refreshSession(), 0);
    });
    return () => {
      clearTimeout(initial);
      subscription?.data.subscription.unsubscribe();
    };
  }, [refreshSession]);
  useEffect(() => {
    if (ready && mode === "demo")
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      } catch {
        /* State remains usable during the current visit. */
      }
  }, [saved, ready, mode]);
  useEffect(() => {
    if (notice) {
      const timeout = setTimeout(() => setNotice(""), 6000);
      return () => clearTimeout(timeout);
    }
  }, [notice]);
  const toggleFavorite = async (id: string) => {
    const was = saved.favorites.includes(id);
    if (mode === "connected") {
      if (!user) {
        setNotice("Inicia sesión para guardar favoritos en tu cuenta.");
        return;
      }
      try {
        await api("/api/favorites", was ? "DELETE" : "POST", {
          propertyId: id,
        });
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "No se guardó el favorito.");
        return;
      }
    }
    setSaved((s) => ({
      ...s,
      favorites: was
        ? s.favorites.filter((x) => x !== id)
        : [...s.favorites, id],
    }));
    setNotice(
      was
        ? "Propiedad retirada de favoritos."
        : mode === "demo"
          ? "Favorito guardado en este navegador."
          : "Favorito guardado en tu cuenta.",
    );
  };
  const toggleCompare = (id: string) => {
    if (!saved.comparison.includes(id) && saved.comparison.length >= 3) {
      setNotice(
        "Puedes comparar hasta tres departamentos. Retira uno para añadir otro.",
      );
      return;
    }
    setSaved((s) => ({
      ...s,
      comparison: s.comparison.includes(id)
        ? s.comparison.filter((x) => x !== id)
        : [...s.comparison, id].slice(0, 3),
    }));
  };
  const submitInquiry = async (
    input: Pick<Inquiry, "propertyId" | "kind" | "preferredDate" | "message">,
  ) => {
    if (mode === "connected") {
      if (!user)
        throw Error("Inicia sesión para registrar una solicitud en tu cuenta.");
      const result = await api("/api/inquiries", "POST", input);
      await refreshSession();
      return result.data.id;
    }
    const at = new Date().toISOString(),
      id = crypto.randomUUID();
    setSaved((s) => ({
      ...s,
      inquiries: [
        {
          ...input,
          id,
          status: "new",
          createdAt: at,
          events: [{ status: "new", at }],
        },
        ...s.inquiries,
      ],
    }));
    return id;
  };
  const updateInquiry = async (id: string, status: Inquiry["status"]) => {
    if (mode === "connected") {
      await api(`/api/admin/inquiries/${id}`, "PATCH", { status });
      await refreshSession();
      return;
    }
    const at = new Date().toISOString();
    setSaved((s) => ({
      ...s,
      inquiries: s.inquiries.map((i) =>
        i.id === id
          ? { ...i, status, events: [...i.events, { status, at }] }
          : i,
      ),
    }));
    setNotice("Estado actualizado en el sandbox local.");
  };
  const updateProperty = async (
    id: string,
    changes: Partial<Pick<Property, "priceUf" | "status">>,
  ) => {
    if (mode === "connected") {
      await api("/api/admin/properties", "POST", { id, ...changes });
      await refreshSession();
      return;
    }
    setSaved((s) => ({
      ...s,
      overrides: { ...s.overrides, [id]: { ...s.overrides[id], ...changes } },
    }));
    setNotice("Cambio aplicado solo a esta demo.");
  };
  const enterDemo = () => {
    sessionStorage.setItem("habitat.sandbox", "1");
    setMode("demo");
    setUser(null);
    setAdmin(false);
    setSaved(readDemo());
    setReady(true);
  };
  return (
    <Context.Provider
      value={{
        ...saved,
        ready,
        mode,
        user,
        admin,
        notice,
        setNotice,
        properties: (mode === "demo" ? PROPERTIES : remoteProperties).map(
          (p) => ({ ...p, ...(mode === "demo" ? saved.overrides[p.id] : {}) }),
        ),
        toggleFavorite,
        toggleCompare,
        submitInquiry,
        updateInquiry,
        updateProperty,
        resetDemo: () => {
          setSaved(EMPTY);
          setNotice("Datos locales de la demo restablecidos.");
        },
        enterDemo,
        refreshSession,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useHabitat() {
  const context = useContext(Context);
  if (!context) throw Error("Provider missing");
  return context;
}
