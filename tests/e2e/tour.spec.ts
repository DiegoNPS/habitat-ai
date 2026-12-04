import { test, expect, type Page } from "@playwright/test";

async function visitTour(page: Page) {
  await page.goto("/");
  const link = page.locator('a[href$="#recorrido"]').first();
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  if (!href) throw new Error("Missing actual tour detail link");
  await page.goto(href);
  const start = page.getByRole("button", { name: "Iniciar recorrido 3D" });
  // The SSR cover is visible before its React click handler has hydrated.
  await expect
    .poll(() =>
      start.evaluate((node) =>
        Object.entries(node as unknown as Record<string, unknown>).some(
          ([key, value]) =>
            key.startsWith("__reactProps$") &&
            typeof value === "object" &&
            value !== null &&
            "onClick" in value &&
            typeof value.onClick === "function",
        ),
      ),
    )
    .toBe(true);
  await start.click();
  const tour = page.getByTestId("apartment-tour");
  await expect(tour).toBeVisible();
  return tour;
}

test("real GLB loads, room navigation moves the camera, walking and looking update its actual state", async ({
  page,
}) => {
  const modelResponse = page.waitForResponse((r) =>
    r.url().endsWith("/models/habitat-apartment.glb"),
  );
  const tour = await visitTour(page);
  expect((await modelResponse).ok()).toBe(true);
  const canvas = tour.locator("canvas");
  await expect(canvas).toBeVisible();
  await expect(
    tour.getByRole("group", { name: "Controles de desplazamiento" }),
  ).toBeVisible({ timeout: 30000 });
  await tour.screenshot({ path: "docs/evidence/tour-desktop.png" });
  const state = tour.getByTestId("camera-position");
  await canvas.focus();
  const initialZ = Number(await state.getAttribute("data-z"));
  try {
    await page.keyboard.down("w");
    await expect
      .poll(async () => Number(await state.getAttribute("data-z")))
      .toBeGreaterThan(initialZ + 0.1);
  } finally {
    await page.keyboard.up("w");
  }
  await tour.getByRole("button", { name: /^Cocina/ }).click();
  await expect(state).toHaveAttribute("data-x", "7.300");
  await expect(state).toHaveAttribute("data-z", "1.600");
  const yaw = await state.getAttribute("data-yaw");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Canvas has no layout box");
  await page.mouse.move(box.x + box.width * 0.7, box.y + 70);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7 - 80, box.y + 85, { steps: 6 });
  await page.mouse.up();
  await expect(state).not.toHaveAttribute("data-yaw", yaw ?? "");
  await page.setViewportSize({ width: 390, height: 844 });
  await tour.screenshot({ path: "docs/evidence/tour-mobile.png" });
  await tour.getByRole("button", { name: "Plano", exact: true }).click();
  await tour
    .getByRole("button", { name: "Ir a Terraza, 9 metros cuadrados" })
    .filter({ visible: true })
    .first()
    .click();
  await expect(state).toHaveAttribute("data-z", "-0.700");
  await expect(tour.getByRole("button", { name: /360|panorama/i })).toHaveCount(
    0,
  );
});

test("WebGL unavailable preserves an accessible interactive floor plan", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type === "webgl" || type === "webgl2") return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  const tour = await visitTour(page);
  await expect(
    tour.getByText(/Tu dispositivo no dispone de WebGL/),
  ).toBeVisible();
  await expect(
    tour.getByRole("button", { name: "Recorrido 3D", exact: true }),
  ).toBeDisabled();
  await tour.getByRole("button", { name: /^Segundo dormitorio/ }).click();
  await expect(tour.getByTestId("camera-position")).toHaveAttribute(
    "data-x",
    "5.500",
  );
  await expect(tour.getByTestId("camera-position")).toHaveAttribute(
    "data-z",
    "4.800",
  );
  await expect(
    tour.getByRole("button", { name: "Reintentar 3D" }),
  ).toBeVisible();
});
