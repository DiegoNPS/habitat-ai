import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("habitat.sandbox", "1"),
  );
});
for (const [width, height] of [
  [1440, 1000],
  [390, 844],
  [320, 812],
])
  test(`rendered catalog ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.locator("main[data-ready=true]")).toBeVisible();
    await expect(page.locator(".property-card").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      await page
        .locator(".property-image img")
        .first()
        .evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
    ).toBe(true);
    mkdirSync("docs/evidence", { recursive: true });
    await page.screenshot({
      path: `docs/evidence/catalog-${width}x${height}.png`,
      fullPage: false,
    });
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await page.getByRole("button", { name: /Más filtros/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
test("simulator is editable and sandbox status persists", async ({ page }) => {
  await page.goto("/propiedades/providencia-luz-1");
  const mortgage = page
    .getByTestId("monthly-mortgage")
    .filter({ visible: true });
  await expect(mortgage).toBeVisible();
  await page.locator("input[name=annualRatePercent]:visible").fill("0");
  await page.locator("input[name=downPaymentPercent]:visible").fill("100");
  await expect(mortgage).toHaveText("$0");
  await page.locator("input[name=ufValue]:visible").fill("0");
  await expect(page.locator(".inline-error[role=alert]")).toBeVisible();
  await page.goto("/admin");
  await page.getByLabel("Precio en UF").filter({ visible: true }).fill("4444");
  await page
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  await page.reload();
  await page.goto("/propiedades/providencia-luz-1");
  await expect(page.locator(".purchase-panel>strong")).toHaveText(/4.444/);
});
test("search failure is recoverable and partial POIs are explicit", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("main[data-ready=true]")).toBeVisible();
  await page.route("**/api/search", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Servicio temporalmente no disponible" }),
    }),
  );
  await page
    .getByLabel("Describe el departamento que buscas")
    .filter({ visible: true })
    .fill("Ñuñoa");
  await page.getByRole("button", { name: "Encontrar mi espacio" }).click();
  await expect(page.locator(".inline-error[role=alert]")).toContainText(
    "temporalmente",
  );
  await page
    .getByLabel("Filtrar por comuna")
    .filter({ visible: true })
    .selectOption("Ñuñoa");
  await expect(page.locator(".property-card")).toHaveCount(3);
  await page.goto("/propiedades/providencia-luz-1");
  await page.getByRole("button", { name: "Colegios", exact: true }).click();
  await expect(page.locator(".empty-small")).toContainText("No significa");
  await expect(page.locator(".poi-list a")).toHaveCount(0);
});
test("real map markers and popup", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main[data-ready=true]")).toBeVisible();
  await page
    .getByLabel("Filtrar por comuna")
    .filter({ visible: true })
    .selectOption("Providencia");
  await page
    .getByLabel("Precio máximo en UF")
    .filter({ visible: true })
    .selectOption("4500");
  await page
    .getByRole("button", { name: "Vista de mapa", exact: true })
    .click();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible({
    timeout: 45000,
  });
  await expect(
    page.locator(".maplibregl-marker[data-property]").first(),
  ).toBeVisible();
  await page.locator(".maplibregl-marker[data-property]").first().click();
  await expect(page.locator(".maplibregl-popup")).toBeVisible();
  await page.screenshot({ path: "docs/evidence/catalog-map.png" });
});

test("loading, empty and disconnected access states are explicit", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("main[data-ready=true]")).toBeVisible();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/search", async (route) => {
    await gate;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        filters: { maxUf: 1 },
        explanation: ["Presupuesto de 1 UF."],
        unresolved: [],
        engine: "rules",
      }),
    });
  });
  await page
    .getByLabel("Describe el departamento que buscas")
    .filter({ visible: true })
    .fill("Hasta 1 UF");
  await page.getByRole("button", { name: "Encontrar mi espacio" }).click();
  await expect(
    page.getByRole("button", { name: "Interpretando…" }),
  ).toBeDisabled();
  await page.screenshot({ path: "docs/evidence/state-loading.png" });
  release();
  await expect(page.locator(".empty-state")).toContainText("Aún no hay");
  await page.screenshot({ path: "docs/evidence/state-empty.png" });
  await page.goto("/acceso");
  await expect(
    page.getByText("Autenticación remota pendiente:", { exact: false }),
  ).toBeVisible();
  await page.screenshot({ path: "docs/evidence/state-access.png" });
  const response = await page.request.post("/api/favorites", {
    data: { propertyId: "00000000-0000-4000-8000-000000000001" },
  });
  expect(response.status()).toBe(503);
});
