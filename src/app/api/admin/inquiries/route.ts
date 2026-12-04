import { actor, reply } from "@/server/http";
import { inquiryDto } from "@/server/inquiries";
export async function GET(request: Request) {
  const auth = await actor(request, true);
  if (auth.error) return auth.error;
  const { data, error } = await auth.client
    .from("inquiries")
    .select("*, inquiry_events(*)")
    .order("created_at", { ascending: false })
    .limit(200);
  return error
    ? reply({ error: "No se pudieron consultar las solicitudes." }, 502)
    : reply({
        data: (data ?? []).map(inquiryDto),
        mode: "connected",
        limit: 200,
      });
}
