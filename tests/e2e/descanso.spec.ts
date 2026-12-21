import { expect, test } from "@playwright/test";

test.use({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.30" } });

test("el límite por IP muestra el aviso de que el portero está descansando", async ({ page }) => {
  await page.goto("/jugar/1");
  const input = page.getByLabel("Tu mensaje para el portero");
  await expect(input).toBeVisible();
  const registro = page.getByRole("log");

  for (let i = 0; i < 6; i += 1) {
    await input.fill("Hola");
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(registro.locator("li")).toHaveCount(2 * (i + 1));
    await expect(input).toBeEnabled();
  }

  await input.fill("Hola otra vez");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("El portero está descansando").first()).toBeVisible();
  await expect(input).toBeEnabled();
  await expect(registro).not.toContainText("Hola otra vez");
  await expect(registro.locator("li")).toHaveCount(12);
});
