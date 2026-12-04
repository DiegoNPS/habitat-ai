import { actor, body, reply } from "@/server/http";
import { propertyUpdate } from "@/server/validation";
export async function POST(request: Request) {
  const auth = await actor(request, true);
  if (auth.error) return auth.error;
  try {
    const parsed = propertyUpdate.safeParse(await body(request));
    if (!parsed.success)
      return reply({ error: "Actualización inválida." }, 400);
    const { id, priceUf, status, published } = parsed.data;
    const changes = {
      ...(priceUf !== undefined ? { price_uf: priceUf } : {}),
      ...(status !== undefined ? { status } : {}),
      ...(published !== undefined ? { published } : {}),
    };
    const { data, error } = await auth.client
      .from("properties")
      .update(changes)
      .eq("id", id)
      .select("id,price_uf,status,published")
      .maybeSingle();
    return error
      ? reply({ error: "Actualización rechazada." }, 422)
      : data
        ? reply({ data })
        : reply({ error: "Propiedad no encontrada." }, 404);
  } catch {
    return reply({ error: "JSON inválido." }, 400);
  }
}
