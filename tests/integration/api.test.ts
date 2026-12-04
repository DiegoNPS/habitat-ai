import { afterEach, describe, expect, it, vi } from "vitest";
import { inquiryInput, propertyUpdate } from "../../src/server/validation";
import { GET as properties } from "../../src/app/api/properties/route";
import { POST as inquiry } from "../../src/app/api/inquiries/route";
import { POST as search } from "../../src/app/api/search/route";
import { GET as session } from "../../src/app/api/session/route";
const provider = vi.hoisted(() => ({ generateText: vi.fn() }));
vi.mock("ai", () => ({
  generateText: provider.generateText,
  Output: { object: (value: unknown) => value },
}));
describe("API without connected services", () => {
  afterEach(() => vi.unstubAllEnvs());
  function noBackend() {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
  }
  it("returns an explicitly synthetic demo catalog", async () => {
    noBackend();
    const response = await properties(
      new Request("http://localhost/api/properties"),
    );
    const json = await response.json();
    expect(json.mode).toBe("demo");
    expect(json.data).toHaveLength(21);
    expect(
      json.data.every((p: { dataKind: string }) => p.dataKind === "synthetic"),
    ).toBe(true);
  });
  it("does not fabricate inquiry persistence when unconfigured", async () => {
    noBackend();
    const response = await inquiry(
      new Request("http://localhost/api/inquiries", {
        method: "POST",
        body: JSON.stringify({
          propertyId: "00000000-0000-4000-8000-000000000001",
          kind: "visit",
        }),
      }),
    );
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("No se guardó");
  });
  it("never grants a public demo administrator", async () => {
    noBackend();
    const json = await (
      await session(new Request("http://localhost/api/session"))
    ).json();
    expect(json).toEqual({ mode: "demo", user: null, admin: false });
  });
  it("uses local rules without paid provider configuration", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("AI_MODEL", "");
    const response = await search(
      new Request("http://localhost/api/search", {
        method: "POST",
        body: JSON.stringify({
          query: "dos dormitorios en Ñuñoa hasta 4500 UF",
        }),
      }),
    );
    const json = await response.json();
    expect(json.engine).toBe("rules");
    expect(json.filters.bedrooms).toBe(2);
    expect(json.filters.maxUf).toBe(4500);
  });
  it("rejects excess keys and long search input", async () => {
    const response = await search(
      new Request("http://localhost/api/search", {
        method: "POST",
        body: JSON.stringify({ query: "x".repeat(2001) }),
      }),
    );
    expect(response.status).toBe(400);
    expect(
      inquiryInput.safeParse({
        propertyId: "00000000-0000-4000-8000-000000000001",
        kind: "visit",
        userId: "attacker",
        status: "scheduled",
      }).success,
    ).toBe(false);
    expect(
      propertyUpdate.safeParse({
        id: "00000000-0000-4000-8000-000000000001",
        priceUf: -1,
      }).success,
    ).toBe(false);
  });
  it("declares model failure and rejects unsupported model filters without a network call", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-only-never-sent");
    vi.stubEnv("AI_MODEL", "test-only");
    provider.generateText.mockResolvedValueOnce({
      output: { filters: { rawSql: "select * from secrets" }, unresolved: [] },
    });
    const response = await search(
      new Request("http://localhost/api/search", {
        method: "POST",
        body: JSON.stringify({ query: "dos dormitorios" }),
      }),
    );
    const json = await response.json();
    expect(json.engine).toBe("rules");
    expect(json.filters.bedrooms).toBe(2);
    expect(json.unresolved.join(" ")).toContain("proveedor generativo");
  });
  it("maps valid nullable model output to domain filters without invented explanations", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-only-never-sent");
    vi.stubEnv("AI_MODEL", "test-only");
    provider.generateText.mockResolvedValueOnce({
      output: {
        filters: {
          communes: null,
          maxUf: 4500,
          minUf: null,
          bedrooms: 2,
          minBathrooms: null,
          minUsableM2: null,
          parking: null,
          storage: null,
          pets: null,
          nearMetro: null,
          tourOnly: null,
          status: null,
        },
        unresolved: ["Vista al mar sin criterio disponible."],
      },
    });
    const json = await (
      await search(
        new Request("http://localhost/api/search", {
          method: "POST",
          body: JSON.stringify({
            query: "dos dormitorios hasta 4500 UF y vista al mar",
          }),
        }),
      )
    ).json();
    expect(json.engine).toBe("model");
    expect(json.filters).toEqual({ maxUf: 4500, bedrooms: 2 });
    expect(json.unresolved).toHaveLength(1);
  });
});
