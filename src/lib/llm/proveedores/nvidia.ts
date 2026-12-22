import { crearProveedorOpenAICompatible } from "@/lib/llm/proveedores/openai-compatible";
import type { ProveedorLLM } from "@/lib/llm/types";

const BASE_URL_POR_DEFECTO = "https://integrate.api.nvidia.com/v1";
/**
 * Modelo verificado el 2026-12-22: responde en ~0,8 s con thinking desactivado.
 * (z-ai/glm-5.3-flash aparece en el catálogo, pero agotaba el timeout de 12 s).
 */
export const MODELO_NVIDIA_POR_DEFECTO = "nvidia/nemotron-3.5-lightning-30b-a3b";

/** Crea el proveedor de NVIDIA leyendo el entorno en el momento de la llamada. */
export function proveedorNvidiaDesdeEnv(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl?: typeof fetch,
): ProveedorLLM | null {
  const apiKey = env.NVIDIA_API_KEY?.trim();
  if (!apiKey) return null;
  const modelo = env.NVIDIA_MODEL?.trim() || MODELO_NVIDIA_POR_DEFECTO;
  // Los nemotron razonan antes de responder y gastan el presupuesto en reasoning;
  // con chat_template_kwargs.thinking=false contestan JSON válido en menos de un segundo.
  const desactivarThinking =
    /nemotron/i.test(modelo) || env.NVIDIA_DISABLE_THINKING?.trim() === "1";
  // Otros modelos de razonamiento (p. ej. inkling) aceptan reasoning_effort: low.
  const reasoningEffort = /inkling/i.test(modelo)
    ? env.NVIDIA_REASONING_EFFORT?.trim() || "low"
    : undefined;
  const extraBody: Record<string, unknown> = {};
  if (desactivarThinking) extraBody.chat_template_kwargs = { thinking: false };
  if (reasoningEffort) extraBody.reasoning_effort = reasoningEffort;
  return crearProveedorOpenAICompatible({
    id: "nvidia",
    baseUrl: env.NVIDIA_BASE_URL?.trim() || BASE_URL_POR_DEFECTO,
    apiKey,
    modelo,
    extraBody: Object.keys(extraBody).length > 0 ? extraBody : undefined,
    fetchImpl,
  });
}
