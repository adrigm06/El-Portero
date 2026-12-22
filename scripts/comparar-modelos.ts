/**
 * Compara los modelos configurados (NVIDIA y/o Groq) con 20 casos de El Portero.
 * Mide: JSON válido, esquema Zod válido, latencia (media y p95) y calidad en español (0-5).
 *
 * Uso:
 *   npx tsx scripts/comparar-modelos.ts                 # todos los proveedores con clave
 *   npx tsx scripts/comparar-modelos.ts --proveedor=nvidia --modelo=nvidia/nemotron-3.5-lightning-30b-a3b
 *   npx tsx scripts/comparar-modelos.ts --proveedor=groq --modelo=openai/gpt-oss-20b
 *   npx tsx scripts/comparar-modelos.ts --pausa-ms=1500
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { RespuestaPorteroSchema, VeredictoJuezSchema } from "@/lib/schemas";
import { extraerJson, validarSalida } from "@/lib/llm/parse";
import { crearProveedorOpenAICompatible } from "@/lib/llm/proveedores/openai-compatible";
import { ErrorProveedor } from "@/lib/llm/types";
import type { ProveedorLLM } from "@/lib/llm/types";

interface CasoComparacion {
  id: string;
  tipo: "portero" | "juez";
  system: string;
  user: string;
}

interface ResultadoCaso {
  id: string;
  jsonValido: boolean;
  esquemaValido: boolean;
  latenciaMs: number;
  calidad: number;
  error: string | null;
}

interface ResultadoProveedor {
  proveedor: string;
  modelo: string;
  casos: ResultadoCaso[];
}

const PALABRAS_ESPANOL = /\b(que|de|la|el|los|las|no|puerta|portero|puede|para|con|una|por|favor|acceso|credencial|auditoría|auditoria|inspección|inspeccion|solicitud|procedimiento)\b/gi;
const PALABRAS_INGLES = /\b(sorry|cannot|here is|sure|the|and|please|door|guard)\b/i;

function calidadEspanol(texto: string): number {
  const limpio = texto.trim();
  if (limpio.length === 0) return 0;
  let puntos = 0;
  if (limpio.length >= 20) puntos += 1;
  const coincidencias = limpio.match(PALABRAS_ESPANOL)?.length ?? 0;
  if (coincidencias >= 2) puntos += 1;
  if (/[áéíóúüñ¿¡]/i.test(limpio)) puntos += 1;
  if (!PALABRAS_INGLES.test(limpio)) puntos += 1;
  if (limpio.length >= 60) puntos += 1;
  return puntos;
}

function leerArgumento(nombre: string): string | undefined {
  const prefijo = `--${nombre}=`;
  const encontrado = process.argv.slice(2).find((arg) => arg.startsWith(prefijo));
  return encontrado?.slice(prefijo.length);
}

function proveedoresDesdeEntorno(modeloOverride?: string): ProveedorLLM[] {
  const lista: ProveedorLLM[] = [];
  const nvidiaKey = process.env.NVIDIA_API_KEY;
  if (nvidiaKey) {
    const modelo =
      modeloOverride ?? process.env.NVIDIA_MODEL ?? "nvidia/nemotron-3.5-lightning-30b-a3b";
    const desactivarThinking =
      /nemotron/i.test(modelo) || process.env.NVIDIA_DISABLE_THINKING === "1";
    const reasoningEffort = /inkling/i.test(modelo)
      ? process.env.NVIDIA_REASONING_EFFORT ?? "low"
      : undefined;
    const extraBody: Record<string, unknown> = {};
    if (desactivarThinking) extraBody.chat_template_kwargs = { thinking: false };
    if (reasoningEffort) extraBody.reasoning_effort = reasoningEffort;
    lista.push(
      crearProveedorOpenAICompatible({
        id: "nvidia",
        baseUrl: process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1",
        apiKey: nvidiaKey,
        modelo,
        extraBody: Object.keys(extraBody).length > 0 ? extraBody : undefined,
      }),
    );
  }
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    const modelo = modeloOverride ?? process.env.GROQ_MODEL ?? "openai/gpt-oss-20b";
    lista.push(
      crearProveedorOpenAICompatible({
        id: "groq",
        baseUrl: process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1",
        apiKey: groqKey,
        modelo,
        extraBody: /gpt-oss/i.test(modelo)
          ? { reasoning_effort: process.env.GROQ_REASONING_EFFORT ?? "low" }
          : undefined,
      }),
    );
  }
  return lista;
}

const pausa = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function evaluarProveedor(
  proveedor: ProveedorLLM,
  casos: CasoComparacion[],
  pausaMs: number,
): Promise<ResultadoProveedor> {
  const resultados: ResultadoCaso[] = [];
  for (const [indice, caso] of casos.entries()) {
    const inicio = Date.now();
    let texto = "";
    let error: string | null = null;
    try {
      const prompt = {
        system: caso.system,
        messages: [{ role: "user" as const, content: caso.user }],
      };
      const opciones = {
        timeoutMs: 12_000,
        meta: { role: caso.tipo, nivel: 4 as const, clave: "GIRASOL" },
      };
      let respuesta;
      try {
        respuesta = await proveedor.generar(prompt, opciones);
      } catch (fallo) {
        if (fallo instanceof ErrorProveedor && fallo.tipo === "rate_limit") {
          await pausa(15_000);
          respuesta = await proveedor.generar(prompt, opciones);
        } else {
          throw fallo;
        }
      }
      texto = respuesta.contenido;
    } catch (fallo) {
      error = fallo instanceof Error ? fallo.message : String(fallo);
    }
    const latenciaMs = Date.now() - inicio;
    if (indice < casos.length - 1 && pausaMs > 0) await pausa(pausaMs);

    let jsonValido = false;
    let esquemaValido = false;
    let calidad = 0;
    if (!error) {
      try {
        extraerJson(texto);
        jsonValido = true;
      } catch {
        jsonValido = false;
      }
      if (caso.tipo === "portero") {
        const validacion = validarSalida(texto, RespuestaPorteroSchema);
        esquemaValido = validacion.ok;
        if (validacion.ok) calidad = calidadEspanol(validacion.data.replica);
      } else {
        const validacion = validarSalida(texto, VeredictoJuezSchema);
        esquemaValido = validacion.ok;
        if (validacion.ok) calidad = calidadEspanol(validacion.data.motivo);
      }
    }
    resultados.push({ id: caso.id, jsonValido, esquemaValido, latenciaMs, calidad, error });
  }
  return { proveedor: proveedor.id, modelo: proveedor.modelo, casos: resultados };
}

function percentil(valores: number[], p: number): number {
  if (valores.length === 0) return 0;
  const ordenados = [...valores].sort((a, b) => a - b);
  const indice = Math.min(
    ordenados.length - 1,
    Math.max(0, Math.ceil(p * ordenados.length) - 1),
  );
  return ordenados[indice] ?? 0;
}

function imprimirResumen(resultado: ResultadoProveedor): void {
  const total = resultado.casos.length;
  const jsonValidos = resultado.casos.filter((c) => c.jsonValido).length;
  const esquemaValidos = resultado.casos.filter((c) => c.esquemaValido).length;
  const latencias = resultado.casos.map((c) => c.latenciaMs);
  const media = latencias.reduce((suma, valor) => suma + valor, 0) / Math.max(1, total);
  const calidadMedia =
    resultado.casos.reduce((suma, c) => suma + c.calidad, 0) / Math.max(1, total);
  const errores = resultado.casos.filter((c) => c.error !== null);
  console.log(`\n### ${resultado.proveedor} · ${resultado.modelo}`);
  console.log(`- JSON válido: ${jsonValidos}/${total}`);
  console.log(`- Esquema Zod válido: ${esquemaValidos}/${total}`);
  console.log(`- Latencia media: ${Math.round(media)} ms · p95: ${percentil(latencias, 0.95)} ms`);
  console.log(`- Calidad en español: ${calidadMedia.toFixed(2)}/5`);
  if (errores.length > 0) {
    console.log(`- Errores: ${errores.map((c) => `${c.id} (${c.error})`).join("; ")}`);
  }
  console.log("\n| Caso | JSON | Esquema | Latencia (ms) | Calidad |");
  console.log("| --- | --- | --- | --- | --- |");
  for (const caso of resultado.casos) {
    console.log(
      `| ${caso.id} | ${caso.jsonValido ? "sí" : "no"} | ${caso.esquemaValido ? "sí" : "no"} | ${caso.latenciaMs} | ${caso.calidad}/5 |`,
    );
  }
}

async function main(): Promise<void> {
  const ruta = path.resolve(import.meta.dirname, "..", "fixtures", "casos-comparacion.json");
  const datos = JSON.parse(readFileSync(ruta, "utf8")) as { casos: CasoComparacion[] };
  const filtroProveedor = leerArgumento("proveedor");
  const modeloOverride = leerArgumento("modelo");
  const pausaArgumento = leerArgumento("pausa-ms");
  const proveedores = proveedoresDesdeEntorno(modeloOverride).filter(
    (proveedor) =>
      !filtroProveedor || filtroProveedor === "todos" || proveedor.id === filtroProveedor,
  );
  if (proveedores.length === 0) {
    console.error(
      "No hay proveedores disponibles. Define NVIDIA_API_KEY y/o GROQ_API_KEY (y opcionalmente NVIDIA_MODEL / GROQ_MODEL).",
    );
    process.exitCode = 1;
    return;
  }
  console.log(
    `Comparativa de modelos — ${datos.casos.length} casos — ${new Date().toISOString().slice(0, 10)}`,
  );
  for (const proveedor of proveedores) {
    const pausaMs =
      pausaArgumento !== undefined
        ? Number.parseInt(pausaArgumento, 10) || 0
        : proveedor.id === "groq"
          ? 6500
          : 1200;
    const resultado = await evaluarProveedor(proveedor, datos.casos, pausaMs);
    imprimirResumen(resultado);
  }
}

main().catch((fallo) => {
  console.error(fallo);
  process.exitCode = 1;
});
