import { PROPERTIES } from "@/lib/data";
import { configuration, getClient } from "@/server/client";
import { reply } from "@/server/http";
export async function GET(request: Request) {
  const client = await getClient(request);
  if (!client)
    return configuration()
      ? reply({ error: "Autorización inválida." }, 401)
      : reply({ data: PROPERTIES, mode: "demo" });
  const { data, error } = await client.from("property_catalog").select("*");
  return error
    ? reply({ error: "No se pudo consultar el catálogo conectado." }, 502)
    : reply({
        data: (data ?? []).map((row) => row.payload),
        mode: "connected",
      });
}
