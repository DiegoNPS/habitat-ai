import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Explicit demo sandbox, including when the development server has Supabase configured.
  // Playwright creates an isolated browser context per test; persistence survives reloads.
  await page.addInitScript(() =>
    sessionStorage.setItem("habitat.sandbox", "1"),
  );
  await page.goto("/");
  await expect(page.locator(".property-card").first()).toBeVisible();
});

test("structured filters combine and an empty result can recover", async ({
  page,
}) => {
  await page
    .getByRole("combobox", { name: "Filtrar por comuna" })
    .selectOption("Providencia");
  await expect(page.locator(".property-card")).toHaveCount(3);
  await page
    .getByRole("combobox", { name: "Filtrar por dormitorios" })
    .selectOption("2");
  await page
    .getByRole("combobox", { name: "Precio máximo en UF" })
    .selectOption("4500");
  await expect(page.locator(".property-card")).toHaveCount(1);
  await expect(page.locator(".property-card")).toContainText("70 m² útiles");
  await page
    .getByRole("combobox", { name: "Precio máximo en UF" })
    .selectOption("3000");
  await expect(page.locator(".property-card")).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Aún no hay un espacio con esa combinación.",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Restablecer búsqueda" }).click();
  await expect(page.locator(".property-card")).toHaveCount(19);
});

test("Spanish natural search displays interpretation and discloses an unsupported request", async ({
  page,
}) => {
  await page
    .getByRole("textbox", { name: "Describe el departamento que buscas" })
    .fill(
      "dos dormitorios en Providencia hasta cuatro mil quinientos UF con vista al mar",
    );
  const interpretationResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/search") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Encontrar mi espacio" }).click();
  const response = await interpretationResponse;
  expect(response.ok(), await response.text()).toBe(true);
  await expect(page.locator(".interpretation")).toContainText("Hasta 4500 UF.");
  await expect(page.locator(".interpretation")).toContainText(
    "Falta precisar:",
  );
  await expect(page.locator(".interpretation")).toContainText("mar");
  await expect(page.locator(".property-card")).toHaveCount(1);
  await expect(page.locator(".property-card")).toContainText("Providencia");
});

test("favorites persist after reload and can be removed from the favorites view", async ({
  page,
}) => {
  const card = page.locator(".property-card").first();
  const id = await card.getAttribute("data-property-id");
  expect(id).toBeTruthy();
  await card.getByRole("button", { name: /Guardar .* en favoritos/ }).click();
  await expect(
    card.getByRole("button", { name: /Quitar .* de favoritos/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/favoritos");
  await expect(page.locator(".property-card")).toHaveCount(1);
  await expect(
    page.locator(`.property-card[data-property-id="${id}"]`),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.locator(`.property-card[data-property-id="${id}"]`),
  ).toBeVisible();
  await page
    .locator(".property-card")
    .getByRole("button", { name: /Quitar .* de favoritos/ })
    .click();
  await expect(page.locator(".property-card")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Tu próxima selección empieza aquí." }),
  ).toBeVisible();
});

test("comparison caps selection at three and preserves it across a reload", async ({
  page,
}) => {
  for (let index = 0; index < 3; index++)
    await page
      .locator(".property-card")
      .nth(index)
      .getByRole("button", { name: /Añadir .* al comparador/ })
      .click();
  await expect(
    page.getByRole("link", { name: "Comparar 3 propiedades" }),
  ).toBeVisible();
  await page
    .locator(".property-card")
    .nth(3)
    .getByRole("button", { name: /Añadir .* al comparador/ })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "hasta tres departamentos",
  );
  await expect(
    page.getByRole("link", { name: "Comparar 3 propiedades" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Comparar 3 propiedades" }),
  ).toBeVisible();
  await expect(page.locator('.card-compare[aria-pressed="true"]')).toHaveCount(
    3,
  );
  await page.getByRole("link", { name: "Comparar 3 propiedades" }).click();
  await expect(page).toHaveURL(/\/comparar$/);
  const table = page.getByRole("table", {
    name: "Comparación de departamentos seleccionados",
  });
  await expect(table).toBeVisible();
  await expect(table).toContainText("4.450");
  await expect(table).toContainText("5.900");
  await expect(table).toContainText("7.200");
});

test("a demo visit request stays visible after reload without claiming a real appointment", async ({
  page,
}) => {
  await page
    .locator(".property-card")
    .first()
    .getByRole("heading")
    .getByRole("link")
    .click();
  await page.getByRole("button", { name: "Solicitar visita de demo" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  await dialog.getByLabel("Fecha preferida").fill(tomorrow);
  await dialog
    .getByLabel("¿Qué te gustaría consultar?")
    .fill("Quiero revisar la distribución de demostración.");
  await dialog.getByRole("button", { name: "Guardar solicitud" }).click();
  await expect(dialog).toContainText(
    "No se enviaron correos ni se confirmó una visita real.",
  );
  await dialog.getByRole("link", { name: "Consultar mis solicitudes" }).click();
  await expect(page).toHaveURL(/\/solicitudes$/);
  await expect(
    page.getByText("Quiero revisar la distribución de demostración.", {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Quiero revisar la distribución de demostración.", {
      exact: true,
    }),
  ).toBeVisible();
});
