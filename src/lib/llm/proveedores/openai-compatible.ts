import { ErrorProveedor } from "@/lib/llm/types";
import type { ProveedorLLM } from "@/lib/llm/types";

export interface ConfigProveedorOpenAICompatible {
  id: string;
  baseUrl: string;
  apiKey: string;
  modelo: string;
  /** Tope de tokens de salida; 800 deja margen a modelos con razonamiento y al JSON. */
  maxTokens?: number;
  /** Parámetros extra del cuerpo (p. ej. reasoning_effort en modelos gpt-oss). */
  extraBody?: Record<string, unknown>;
  fetchImpl?: typeof fetch;
}

function extraerContenido(datos: unknown): string {
  if (typeof datos !== "object" || datos === null) return "";
  const choices = (datos as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return "";
  const primera = choices[0];
  if (typeof primera !== "object" || primera === null) return "";
  const message = (primera as { message?: unknown }).message;
  if (typeof message !== "object" || message === null) return "";
  const content = (message as { content?: unknown }).content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((parte) => {
        if (typeof parte === "string") return parte;
        if (typeof parte === "object" && parte !== null) {
          const texto = (parte as { text?: unknown }).text;
          if (typeof texto === "string") return texto;
        }
        return "";
      })
      .join("");
  }
  return "";
}

function esErrorAborto(error: unknown): boolean {
  return (
    error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")
  );
}

/** Proveedor compatible con /chat/completions de OpenAI (NVIDIA, Groq, etc.). */
export function crearProveedorOpenAICompatible(
  config: ConfigProveedorOpenAICompatible,
): ProveedorLLM {
  const url = `${config.baseUrl.replace(/\/$/, "")}/chat/completions`;
  return {
    id: config.id,
    modelo: config.modelo,
    async generar(prompt, opciones) {
      const control = new AbortController();
      let temporizador: ReturnType<typeof setTimeout> | undefined;
      const fetchFn = config.fetchImpl ?? globalThis.fetch;
      const cuerpo = {
        model: config.modelo,
        messages: [
          { role: "system", content: prompt.system },
          ...prompt.messages.map((mensaje) => ({ role: mensaje.role, content: mensaje.content })),
        ],
        temperature: 0.4,
        max_tokens: config.maxTokens ?? 800,
        stream: false,
        ...config.extraBody,
      };
      const tarea = (async (): Promise<string> => {
        const respuesta = await fetchFn(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(cuerpo),
          signal: control.signal,
        });
        if (!respuesta.ok) {
          if (respuesta.status === 429) {
            throw new ErrorProveedor("El proveedor ha limitado la frecuencia de peticiones", "rate_limit", 429);
          }
          if (respuesta.status >= 500) {
            throw new ErrorProveedor(
              `El proveedor ha fallado con estado ${respuesta.status}`,
              "servidor",
              respuesta.status,
            );
          }
          throw new ErrorProveedor(
            `El proveedor ha rechazado la petición con estado ${respuesta.status}`,
            "cliente",
            respuesta.status,
          );
        }
        let datos: unknown;
        try {
          datos = await respuesta.json();
        } catch {
          throw new ErrorProveedor("Respuesta JSON inválida del proveedor", "servidor", respuesta.status);
        }
        const contenido = extraerContenido(datos);
        if (!contenido.trim()) {
          throw new ErrorProveedor("El proveedor ha devuelto una respuesta vacía", "servidor", respuesta.status);
        }
        return contenido;
      })();
      const limite = new Promise<never>((_, rechazar) => {
        temporizador = setTimeout(() => {
          control.abort();
          rechazar(new ErrorProveedor("Tiempo de espera agotado", "timeout"));
        }, opciones.timeoutMs);
      });
      try {
        const contenido = await Promise.race([tarea, limite]);
        return { contenido };
      } catch (error) {
        if (error instanceof ErrorProveedor) throw error;
        if (control.signal.aborted || esErrorAborto(error)) {
          throw new ErrorProveedor("Tiempo de espera agotado", "timeout");
        }
        if (error instanceof TypeError) {
          throw new ErrorProveedor("Error de red al contactar con el proveedor", "red");
        }
        throw new ErrorProveedor(
          error instanceof Error ? error.message : "Error desconocido del proveedor",
          "desconocido",
        );
      } finally {
        if (temporizador !== undefined) clearTimeout(temporizador);
      }
    },
  };
}
