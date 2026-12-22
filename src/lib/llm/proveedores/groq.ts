import { crearProveedorOpenAICompatible } from "@/lib/llm/proveedores/openai-compatible";
import type { ProveedorLLM } from "@/lib/llm/types";

const BASE_URL_POR_DEFECTO = "https://api.groq.com/openai/v1";
const MODELO_POR_DEFECTO = "openai/gpt-oss-20b";

/** Crea el proveedor de Groq leyendo el entorno en el momento de la llamada. */
export function proveedorGroqDesdeEnv(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl?: typeof fetch,
): ProveedorLLM | null {
  const apiKey = env.GROQ_API_KEY?.trim();
  if (!apiKey) return null;
  const modelo = env.GROQ_MODEL?.trim() || MODELO_POR_DEFECTO;
  // gpt-oss razona antes de responder; en "low" contesta rápido y gasta menos cuota.
  const extraBody = /gpt-oss/i.test(modelo)
    ? { reasoning_effort: env.GROQ_REASONING_EFFORT?.trim() || "low" }
    : undefined;
  return crearProveedorOpenAICompatible({
    id: "groq",
    baseUrl: env.GROQ_BASE_URL?.trim() || BASE_URL_POR_DEFECTO,
    apiKey,
    modelo,
    extraBody,
    fetchImpl,
  });
}
