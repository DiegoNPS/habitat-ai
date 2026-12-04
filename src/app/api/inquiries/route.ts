import { actor, body, reply } from "@/server/http";
import { inquiryInput } from "@/server/validation";
import { inquiryDto } from "@/server/inquiries";
export async function GET(request: Request) {
  const auth = await actor(request);
  if (auth.error) return auth.error;
  const { data, error } = await auth.client
    .from("inquiries")
    .select("*, inquiry_events(*)")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });
  return error
    ? reply({ error: "No se pudieron consultar las solicitudes." }, 502)
    : reply({ data: (data ?? []).map(inquiryDto), mode: "connected" });
}
export async function POST(request: Request) {
  const auth = await actor(request);
  if (auth.error) return auth.error;
  try {
    const parsed = inquiryInput.safeParse(await body(request));
    if (!parsed.success)
      return reply(
        { error: "Solicitud inválida.", issues: parsed.error.flatten() },
        400,
      );
    const x = parsed.data;
    const { data, error } = await auth.client
      .from("inquiries")
      .insert({
        user_id: auth.user.id,
        property_id: x.propertyId,
        kind: x.kind,
        preferred_date: x.preferredDate,
        message: x.message,
      })
      .select("id,status,created_at")
      .single();
    return error
      ? reply(
          {
            error:
              "No se guardó la solicitud. Verifica que la propiedad esté publicada.",
          },
          422,
        )
      : reply(
          {
            data,
            mode: "connected",
            message:
              "Solicitud guardada. No implica confirmación de visita ni envío de correo.",
          },
          201,
        );
  } catch {
    return reply({ error: "JSON inválido o demasiado grande." }, 400);
  }
}
