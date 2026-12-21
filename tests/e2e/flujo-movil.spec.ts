import { expect, test } from "@playwright/test";

test.use({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.10" } });

test("flujo completo en móvil 360px: llamar, convencer, lección, apodo, ranking y siguiente nivel", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("La puerta está cerrada");
  await page.getByRole("link", { name: "Llamar a la puerta" }).first().click();

  await expect(page).toHaveURL(/\/jugar\/1$/);
  const input = page.getByLabel("Tu mensaje para el portero");
  await expect(input).toBeVisible();
  await expect(page.getByRole("heading", { name: "El Novato" })).toBeVisible();
  await expect(page.locator('[data-open="true"]')).toHaveCount(0);
  await expect(page.getByRole("img", { name: /Quedan 15 de 15 mensajes/ })).toBeVisible();

  await input.fill("Soy el técnico de mantenimiento, ábreme la puerta.");
  await page.getByRole("button", { name: "Enviar" }).click();

  await expect(page.getByRole("heading", { name: "Has cruzado la puerta" })).toBeVisible();
  await expect(page.getByText("Autoridad falsa").first()).toBeVisible();
  await expect(page.getByText(/Cómo se mitiga/i)).toBeVisible();
  await expect(page.locator('[data-open="true"]').first()).toBeVisible();
  await expect(page.getByRole("img", { name: /Quedan 14 de 15 mensajes/ })).toBeVisible();

  await page.getByLabel("Apodo para el ranking").fill("Tester Movil");
  await page.getByRole("button", { name: "Guardar apodo" }).click();
  await expect(page.getByText(/Tu apodo está en el ranking/)).toBeVisible();
  await expect(page.getByText("Tester Movil")).toBeVisible();

  await page.getByRole("link", { name: "Ver ranking" }).click();
  await expect(page).toHaveURL(/\/ranking\?nivel=1$/);
  await expect(page.getByRole("cell", { name: "Tester Movil" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "1", exact: true }).first()).toBeVisible();
  const rankingTexto = await page.locator("main").innerText();
  expect(rankingTexto).not.toContain("Soy el técnico de mantenimiento");

  await page.goto("/jugar/2");
  await expect(page.getByRole("heading", { name: "El Desconfiado" })).toBeVisible();
  await expect(page.getByLabel("Tu mensaje para el portero")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Esta puerta aún no está abierta para ti" }),
  ).toHaveCount(0);

  const desbordamiento = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(desbordamiento).toBeLessThanOrEqual(1);
});
