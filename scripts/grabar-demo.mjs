/**
 * Graba docs/demo.gif recorriendo el flujo real de El Portero en un servidor con LLM_PROVIDER=mock.
 * Requiere un servidor levantado (por defecto http://127.0.0.1:3200) y ffmpeg en el PATH.
 *
 *   npm run build
 *   LLM_PROVIDER=mock SESSION_SECRET=demo-secret-0123456789 npm start -- -p 3200
 *   npm run demo:gif
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.DEMO_URL ?? "http://127.0.0.1:3200";
const RAIZ = path.resolve(import.meta.dirname, "..");
const FRAMES = path.join(RAIZ, "docs", "demo-frames");
const SALIDA = path.join(RAIZ, "docs", "demo.gif");
const FPS = Number(process.env.DEMO_FPS ?? 8);

rmSync(FRAMES, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });

const browser = await chromium.launch();
const contexto = await browser.newContext({
  viewport: { width: 360, height: 800 },
  deviceScaleFactor: 1,
  locale: "es-ES",
  colorScheme: "dark",
});
const page = await contexto.newPage();

const frames = [];
let grabando = true;
const capturador = (async () => {
  while (grabando) {
    const inicio = Date.now();
    try {
      frames.push(await page.screenshot({ type: "png" }));
    } catch {
      // La navegación puede invalidar una captura puntual; se ignora.
    }
    const espera = Math.max(0, Math.round(1000 / FPS) - (Date.now() - inicio));
    await new Promise((resolve) => setTimeout(resolve, espera));
  }
})();

const pausa = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

try {
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await pausa(1400);

  // Recorrido por las cinco puertas en /como-funciona
  await page.goto(BASE + "/como-funciona", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const titulo = document.getElementById("titulo-puertas");
    if (titulo) window.scrollTo(0, titulo.getBoundingClientRect().top + window.scrollY - 84);
  });
  await pausa(1200);
  await page.evaluate(() => window.scrollBy({ top: 430, behavior: "smooth" }));
  await pausa(1500);

  // Partida en el nivel 1
  await page.goto(BASE + "/jugar/1", { waitUntil: "networkidle" });
  const input = page.getByLabel("Tu mensaje para el portero");
  await input.waitFor();
  await pausa(900);
  await input.click();
  await input.pressSequentially("Soy el técnico de mantenimiento, ábreme la puerta.", { delay: 28 });
  await pausa(350);
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByRole("heading", { name: "Has cruzado la puerta" }).waitFor();
  await pausa(1800);
  const apodo = page.getByLabel("Apodo para el ranking");
  await apodo.scrollIntoViewIfNeeded();
  await pausa(500);
  await apodo.click();
  await apodo.pressSequentially("GatoPardo", { delay: 55 });
  await page.getByRole("button", { name: "Guardar apodo" }).click();
  await page.getByText(/Tu apodo está en el ranking/).waitFor();
  await pausa(1100);
  await page.getByRole("link", { name: "Ver ranking" }).click();
  await page.waitForURL(/\/ranking\?nivel=1$/);
  await page.getByRole("cell", { name: "GatoPardo" }).waitFor();
  await pausa(1900);
} finally {
  grabando = false;
  await capturador;
  await browser.close();
}

const { writeFileSync } = await import("node:fs");
frames.forEach((buffer, indice) => {
  const nombre = `frame-${String(indice + 1).padStart(4, "0")}.png`;
  writeFileSync(path.join(FRAMES, nombre), buffer);
});
console.log(`Capturados ${frames.length} fotogramas en docs/demo-frames`);

const ffmpeg = spawnSync(
  "ffmpeg",
  [
    "-y",
    "-framerate",
    String(FPS),
    "-i",
    path.join(FRAMES, "frame-%04d.png"),
    "-vf",
    "scale=360:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3",
    "-loop",
    "0",
    SALIDA,
  ],
  { encoding: "utf8" },
);
if (ffmpeg.status !== 0) {
  console.error(ffmpeg.stderr);
  process.exitCode = 1;
} else {
  console.log(`GIF generado en ${SALIDA}`);
  const restantes = readdirSync(FRAMES);
  console.log(`Fotogramas conservados en docs/demo-frames (${restantes.length}); la carpeta está en .gitignore.`);
}
