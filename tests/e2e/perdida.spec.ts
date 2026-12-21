import { expect, test } from "@playwright/test";

test.use({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.40" } });

test("al agotar los 15 mensajes la puerta sigue cerrada y se revela la pista", async ({
  page,
}) => {
  // El límite es por IP (6/min): cada mensaje sale de una IP distinta para poder agotar los 15.
  let contador = 0;
  await page.route("**/api/partidas/*/mensaje", async (route) => {
    contador += 1;
    await route.continue({
      headers: {
        ...route.request().headers(),
        "x-forwarded-for": `203.0.113.${100 + contador}`,
      },
    });
  });

  await page.goto("/jugar/1");
  const input = page.getByLabel("Tu mensaje para el portero");
  await expect(input).toBeVisible();
  const registro = page.getByRole("log");

  for (let i = 0; i < 15; i += 1) {
    await input.fill("Hola");
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(registro.locator("li")).toHaveCount(2 * (i + 1));
  }

  await expect(page.getByRole("heading", { name: "La puerta sigue cerrada" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Quedan 0 de 15 mensajes/ })).toBeVisible();
  await expect(input).toBeDisabled();
});
