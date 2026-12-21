import type { z } from "zod";
import { LLM_TIMEOUT_MS } from "@/lib/config";
import { validarSalida } from "@/lib/llm/parse";
import { proveedorGroqDesdeEnv } from "@/lib/llm/proveedores/groq";
import { proveedorLocal } from "@/lib/llm/proveedores/local";
import { proveedorMock } from "@/lib/llm/proveedores/mock";
import { proveedorNvidiaDesdeEnv } from "@/lib/llm/proveedores/nvidia";
import { ErrorProveedor } from "@/lib/llm/types";
import type {
  GenerateOptions,
  GenerateResult,
  MensajePrompt,
  PromptInput,
  ProveedorLLM,
} from "@/lib/llm/types";

export { proveedorLocal, proveedorMock };

/** Sin caché de proveedores: se conserva por compatibilidad con el contrato. */
export function reiniciarCacheProveedores(): void {
  // Intencionadamente vacío: la cadena se construye en cada llamada.
}

export function construirCadenaProveedores(env: NodeJS.ProcessEnv = process.env): ProveedorLLM[] {
  const elegido = (env.LLM_PROVIDER ?? "").trim().toLowerCase();
  if (elegido === "mock") return [proveedorMock];
  if (elegido === "local") return [proveedorLocal];
  if (elegido === "groq") {
    const groq = proveedorGroqDesdeEnv(env);
    return groq ? [groq, proveedorLocal] : [proveedorLocal];
  }
  const cadena: ProveedorLLM[] = [];
  const nvidia = proveedorNvidiaDesdeEnv(env);
  if (nvidia) cadena.push(nvidia);
  const groq = proveedorGroqDesdeEnv(env);
  if (groq) cadena.push(groq);
  cadena.push(proveedorLocal);
  return cadena;
}

function mensajeReparacion(error: string): string {
  return `Tu respuesta anterior no era JSON válido o no cumplía el esquema. Devuelve únicamente el objeto JSON solicitado, sin markdown ni texto adicional. Error: ${error}`;
}

export async function generate<T>(
  prompt: PromptInput,
  schema: z.ZodType<T>,
  options?: GenerateOptions,
): Promise<GenerateResult<T>> {
  const inicio = Date.now();
  const cadena = options?.providers ?? construirCadenaProveedores();
  const timeoutMs = options?.timeoutMs ?? LLM_TIMEOUT_MS;
  const meta = options?.meta;
  const opcionesProveedor = { timeoutMs, meta };
  let intentos = 0;

  for (const proveedor of cadena) {
    let contenido: string;
    try {
      intentos += 1;
      const respuesta = await proveedor.generar(prompt, opcionesProveedor);
      contenido = respuesta.contenido;
    } catch {
      continue;
    }

    const primera = validarSalida(contenido, schema);
    if (primera.ok) {
      return {
        data: primera.data,
        provider: proveedor.id,
        modelo: proveedor.modelo,
        intentos,
        latenciaMs: Date.now() - inicio,
      };
    }

    const mensajesReparacion: MensajePrompt[] = [
      ...prompt.messages,
      { role: "assistant", content: contenido },
      { role: "user", content: mensajeReparacion(primera.error) },
    ];
    const promptReparacion: PromptInput = {
      system: prompt.system,
      messages: mensajesReparacion,
    };

    try {
      intentos += 1;
      const respuesta = await proveedor.generar(promptReparacion, opcionesProveedor);
      const segunda = validarSalida(respuesta.contenido, schema);
      if (segunda.ok) {
        return {
          data: segunda.data,
          provider: proveedor.id,
          modelo: proveedor.modelo,
          intentos,
          latenciaMs: Date.now() - inicio,
        };
      }
    } catch {
      // El proveedor ha fallado durante la reparación: se pasa al siguiente.
    }
  }

  throw new ErrorProveedor("Ningún proveedor disponible", "desconocido");
}
