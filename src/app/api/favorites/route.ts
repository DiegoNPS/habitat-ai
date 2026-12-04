import { actor, body, reply } from "@/server/http";
import { favoriteInput } from "@/server/validation";
export async function GET(request: Request) {
  const auth = await actor(request);
  if (auth.error) return auth.error;
  const { data, error } = await auth.client
    .from("favorites")
    .select("property_id")
    .eq("user_id", auth.user.id);
  return error
    ? reply({ error: "No se pudieron consultar los favoritos." }, 502)
    : reply({ data: data.map((x) => x.property_id), mode: "connected" });
}
async function mutate(request: Request, remove: boolean) {
  const auth = await actor(request);
  if (auth.error) return auth.error;
  try {
    const parsed = favoriteInput.safeParse(await body(request));
    if (!parsed.success) return reply({ error: "Propiedad inválida." }, 400);
    const query = remove
      ? auth.client
          .from("favorites")
          .delete()
          .eq("user_id", auth.user.id)
          .eq("property_id", parsed.data.propertyId)
      : auth.client
          .from("favorites")
          .upsert(
            { user_id: auth.user.id, property_id: parsed.data.propertyId },
            { onConflict: "user_id,property_id", ignoreDuplicates: true },
          );
    const { error } = await query;
    return error
      ? reply({ error: "No se guardó el cambio." }, 422)
      : reply({ ok: true, mode: "connected" });
  } catch {
    return reply({ error: "JSON inválido." }, 400);
  }
}
export const POST = (request: Request) => mutate(request, false);
export const DELETE = (request: Request) => mutate(request, true);
