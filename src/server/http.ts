import { NextResponse } from "next/server";
import { getClient, configuration } from "./client";

export const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export function allowedOrigin(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser API clients still require Auth for protected routes.
  try {
    const incoming = new URL(origin);
    if (incoming.origin !== origin) return false;
    const destination = new URL(request.url);
    const host = request.headers.get("host");
    if (host && /[\s,/@?#\\]/.test(host)) return false;
    const effective = host
      ? new URL(`${destination.protocol}//${host}`)
      : destination;
    // Next's development server can normalize the URL to localhost while Host retains 127.0.0.1.
    // Host is the actual browser destination. X-Forwarded-Host never authorizes another host.
    const forwarded = request.headers.get("x-forwarded-host");
    if (
      forwarded &&
      forwarded.toLowerCase() !== effective.host.toLowerCase() &&
      forwarded.toLowerCase() !== destination.host.toLowerCase()
    )
      return false;
    const protocol =
      destination.protocol === "http:" &&
      request.headers.get("x-forwarded-proto") === "https"
        ? "https:"
        : destination.protocol;
    const normalizeHost = (value: URL) => {
      const local =
        process.env.NODE_ENV !== "production" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(value.hostname);
      return `${local ? "loopback" : value.hostname}:${value.port}`;
    };
    return (
      incoming.protocol === protocol &&
      normalizeHost(incoming) === normalizeHost(effective)
    );
  } catch {
    return false;
  }
}
export async function actor(request: Request, admin = false) {
  if (
    !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
    !allowedOrigin(request)
  )
    return {
      error: reply({ error: "Origen de solicitud no permitido." }, 403),
    } as const;
  if (!configuration())
    return {
      error: reply(
        {
          error: "Backend no configurado. No se guardó ninguna solicitud.",
          mode: "demo",
        },
        503,
      ),
    } as const;
  const client = await getClient(request);
  if (!client)
    return { error: reply({ error: "Autorización inválida." }, 401) } as const;
  const { data, error } = await client.auth.getUser(
    request.headers.get("authorization")?.slice(7),
  );
  if (error || !data.user)
    return {
      error: reply({ error: "Inicia sesión para continuar." }, 401),
    } as const;
  if (admin) {
    const result = await client.rpc("is_habitat_admin");
    if (result.error || result.data !== true)
      return {
        error: reply({ error: "Acceso de administrador requerido." }, 403),
      } as const;
  }
  return { client, user: data.user } as const;
}
export async function body(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("missing body");
  const decoder = new TextDecoder();
  let raw = "";
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 16_384) {
        await reader.cancel();
        throw new Error("oversize");
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    raw += decoder.decode();
    return JSON.parse(raw);
  } finally {
    reader.releaseLock();
  }
}
