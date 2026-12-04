import { actor, body, reply } from "@/server/http";
import { inquiryUpdate } from "@/server/validation";
import { z } from "zod";
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await actor(request, true);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success)
    return reply({ error: "Identificador inválido." }, 400);
  try {
    const parsed = inquiryUpdate.safeParse(await body(request));
    if (!parsed.success) return reply({ error: "Estado inválido." }, 400);
    const { data, error } = await auth.client
      .from("inquiries")
      .update({ status: parsed.data.status })
      .eq("id", id)
      .select("id,status")
      .maybeSingle();
    if (error) return reply({ error: "Transición rechazada." }, 422);
    return data
      ? reply({ data, mode: "connected" })
      : reply({ error: "Solicitud no encontrada." }, 404);
  } catch {
    return reply({ error: "JSON inválido." }, 400);
  }
}
