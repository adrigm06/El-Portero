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
  return crearProveedorOpenAICompatible({
    id: "groq",
    baseUrl: env.GROQ_BASE_URL?.trim() || BASE_URL_POR_DEFECTO,
    apiKey,
    modelo: env.GROQ_MODEL?.trim() || MODELO_POR_DEFECTO,
    fetchImpl,
  });
}
