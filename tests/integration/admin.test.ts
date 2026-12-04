import { afterEach, describe, expect, it, vi } from "vitest";
import { getClient } from "../../src/server/client";
import { GET } from "../../src/app/api/admin/inquiries/route";
import { POST } from "../../src/app/api/inquiries/route";
import { allowedOrigin, body } from "../../src/server/http";
import { takeModelBudget } from "../../src/server/model-budget";
vi.mock("../../src/server/client", () => ({
  configuration: () => ({
    url: "https://test.invalid",
    key: "public-test-key",
  }),
  getClient: vi.fn(),
}));
type Client = NonNullable<Awaited<ReturnType<typeof getClient>>>;
describe("administrative API security boundaries", () => {
  afterEach(() => vi.clearAllMocks());
  it("rejects an anonymous caller before touching inquiry data", async () => {
    const from = vi.fn();
    vi.mocked(getClient).mockResolvedValue({
      auth: {
        getUser: vi
          .fn()
          .mockResolvedValue({ data: { user: null }, error: null }),
      },
      from,
    } as unknown as Client);
    expect(
      (await GET(new Request("http://localhost/api/admin/inquiries"))).status,
    ).toBe(401);
    expect(from).not.toHaveBeenCalled();
  });
  it("rejects a signed-in nonadmin regardless of user metadata", async () => {
    const from = vi.fn();
    vi.mocked(getClient).mockResolvedValue({
      auth: {
        getUser: vi
          .fn()
          .mockResolvedValue({
            data: { user: { id: "user-1", user_metadata: { role: "admin" } } },
            error: null,
          }),
      },
      rpc: vi.fn().mockResolvedValue({ data: false, error: null }),
      from,
    } as unknown as Client);
    expect(
      (await GET(new Request("http://localhost/api/admin/inquiries"))).status,
    ).toBe(403);
    expect(from).not.toHaveBeenCalled();
  });
  it("returns admin inquiries only after successful role verification", async () => {
    const row = {
      id: "request-1",
      property_id: "property-1",
      kind: "information",
      preferred_date: null,
      message: "Private message",
      status: "new",
      created_at: "2026-12-03T12:00:00Z",
      inquiry_events: [],
    };
    const limit = vi.fn().mockResolvedValue({ data: [row], error: null });
    const from = vi
      .fn()
      .mockReturnValue({
        select: vi
          .fn()
          .mockReturnValue({ order: vi.fn().mockReturnValue({ limit }) }),
      });
    vi.mocked(getClient).mockResolvedValue({
      auth: {
        getUser: vi
          .fn()
          .mockResolvedValue({
            data: { user: { id: "admin-1" } },
            error: null,
          }),
      },
      rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
      from,
    } as unknown as Client);
    const response = await GET(
      new Request("http://localhost/api/admin/inquiries"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await response.json()).data[0].propertyId).toBe("property-1");
    expect(limit).toHaveBeenCalledWith(200);
  });
  it("rejects cross-origin authenticated mutations before Auth calls", async () => {
    const response = await POST(
      new Request("http://localhost/api/inquiries", {
        method: "POST",
        headers: { origin: "https://attacker.invalid" },
        body: "{}",
      }),
    );
    expect(response.status).toBe(403);
    expect(getClient).not.toHaveBeenCalled();
    expect(
      allowedOrigin(
        new Request("http://localhost", {
          headers: { "sec-fetch-site": "cross-site" },
        }),
      ),
    ).toBe(false);
  });
  it("enforces the JSON limit in bytes, including multibyte input", async () => {
    const request = new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ message: "ñ".repeat(9000) }),
    });
    await expect(body(request)).rejects.toThrow("oversize");
  });
  it("accepts the real local Host when Next normalizes the URL to localhost", () => {
    expect(
      allowedOrigin(
        new Request("http://localhost:4190/api/search", {
          headers: {
            host: "127.0.0.1:4190",
            origin: "http://127.0.0.1:4190",
            "x-forwarded-host": "127.0.0.1:4190",
            "sec-fetch-site": "same-origin",
          },
        }),
      ),
    ).toBe(true);
    expect(
      allowedOrigin(
        new Request("http://localhost:4190/api/search", {
          headers: { origin: "http://127.0.0.1:4190" },
        }),
      ),
    ).toBe(true);
  });
  it("rejects different ports, malicious forwarded hosts and foreign origins", () => {
    expect(
      allowedOrigin(
        new Request("http://localhost:4190", {
          headers: { host: "127.0.0.1:4190", origin: "http://127.0.0.1:4191" },
        }),
      ),
    ).toBe(false);
    expect(
      allowedOrigin(
        new Request("https://habitat.example", {
          headers: {
            host: "habitat.example",
            origin: "https://attacker.invalid",
            "x-forwarded-host": "attacker.invalid",
          },
        }),
      ),
    ).toBe(false);
    expect(
      allowedOrigin(
        new Request("https://habitat.example", {
          headers: {
            host: "habitat.example",
            origin: "https://attacker.invalid",
          },
        }),
      ),
    ).toBe(false);
    expect(
      allowedOrigin(
        new Request("http://internal:3000", {
          headers: {
            host: "habitat.example",
            origin: "https://habitat.example",
            "x-forwarded-host": "habitat.example",
            "x-forwarded-proto": "https",
          },
        }),
      ),
    ).toBe(true);
  });
  it("bounds paid model attempts per instance and resets after a minute", () => {
    const start = 10_000_000;
    for (let i = 0; i < 10; i++) expect(takeModelBudget(start)).toBe(true);
    expect(takeModelBudget(start)).toBe(false);
    expect(takeModelBudget(start + 60_000)).toBe(true);
  });
});
