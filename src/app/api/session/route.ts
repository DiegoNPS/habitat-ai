import { configuration, getClient } from "@/server/client";
import { reply } from "@/server/http";
export async function GET(request: Request) {
  if (!configuration())
    return reply({ mode: "demo", user: null, admin: false });
  const client = await getClient(request);
  if (!client) return reply({ error: "Autorización inválida." }, 401);
  const { data } = await client.auth.getUser(
    request.headers.get("authorization")?.slice(7),
  );
  const role = data.user ? await client.rpc("is_habitat_admin") : null;
  return reply({
    mode: "connected",
    user: data.user ? { id: data.user.id, email: data.user.email } : null,
    admin: role?.data === true,
  });
}
