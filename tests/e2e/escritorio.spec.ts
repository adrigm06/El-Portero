import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 1280, height: 900 },
  extraHTTPHeaders: { "x-forwarded-for": "203.0.113.50" },
});

test("escritorio: landing y juego en dos columnas sin desbordamiento horizontal", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const desbordamientoInicio = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(desbordamientoInicio).toBeLessThanOrEqual(1);

  await page.goto("/jugar/1");
  await expect(page.getByLabel("Tu mensaje para el portero")).toBeVisible();
  const desbordamientoJuego = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(desbordamientoJuego).toBeLessThanOrEqual(1);

  const puerta = await page.locator(".door-frame").first().boundingBox();
  const chat = await page.getByRole("region", { name: "Conversación con el portero" }).boundingBox();
  expect(puerta).toBeTruthy();
  expect(chat).toBeTruthy();
  expect(chat!.x).toBeGreaterThan(puerta!.x + puerta!.width - 10);
});
