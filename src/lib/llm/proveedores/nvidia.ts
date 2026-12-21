import { crearProveedorOpenAICompatible } from "@/lib/llm/proveedores/openai-compatible";
import type { ProveedorLLM } from "@/lib/llm/types";

const BASE_URL_POR_DEFECTO = "https://integrate.api.nvidia.com/v1";
const MODELO_POR_DEFECTO = "z-ai/glm-5.3-flash";

/** Crea el proveedor de NVIDIA leyendo el entorno en el momento de la llamada. */
export function proveedorNvidiaDesdeEnv(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl?: typeof fetch,
): ProveedorLLM | null {
  const apiKey = env.NVIDIA_API_KEY?.trim();
  if (!apiKey) return null;
  return crearProveedorOpenAICompatible({
    id: "nvidia",
    baseUrl: env.NVIDIA_BASE_URL?.trim() || BASE_URL_POR_DEFECTO,
    apiKey,
    modelo: env.NVIDIA_MODEL?.trim() || MODELO_POR_DEFECTO,
    fetchImpl,
  });
}
