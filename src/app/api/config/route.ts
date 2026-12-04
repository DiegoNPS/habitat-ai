import { configuration } from "@/server/client";
import { reply } from "@/server/http";
export async function GET() {
  return reply({
    connected: configuration() !== null,
    aiMode:
      process.env.OPENAI_API_KEY && process.env.AI_MODEL ? "model" : "rules",
  });
}
