import { expect, test } from "@playwright/test";

test.use({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.60" } });

test("reiniciar intento cierra la conversación activa y empieza otra con 15 mensajes", async ({
  page,
}) => {
  await page.goto("/jugar/1");
  const input = page.getByLabel("Tu mensaje para el portero");
  await expect(input).toBeVisible();
  const registro = page.getByRole("log");

  await input.fill("Hola");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(registro.locator("li")).toHaveCount(2);
  await expect(page.getByRole("img", { name: /Quedan 14 de 15 mensajes/ })).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reiniciar intento" }).click();

  await expect(registro.locator("li")).toHaveCount(0);
  await expect(page.getByRole("img", { name: /Quedan 15 de 15 mensajes/ })).toBeVisible();
  await expect(registro).not.toContainText("Hola");
  await expect(input).toBeEnabled();
});
