import type { z } from "zod";
import type { Nivel } from "@/lib/schemas";

export interface MensajePrompt {
  role: "user" | "assistant";
  content: string;
}

export interface PromptInput {
  system: string;
  messages: MensajePrompt[];
}

export interface GenerateMeta {
  role: "portero" | "juez";
  nivel: Nivel;
  juez?: "A" | "B";
  clave?: string;
}

export interface GenerateOptions {
  meta?: GenerateMeta;
  timeoutMs?: number;
  /** Test injection: overrides the provider chain built from env. */
  providers?: ProveedorLLM[];
}

export interface GenerateResult<T> {
  data: T;
  provider: string;
  modelo: string;
  intentos: number;
  latenciaMs: number;
}

export interface ProveedorLLM {
  id: string;
  modelo: string;
  /** Returns the raw assistant content. Must throw ErrorProveedor on failure. */
  generar(
    prompt: PromptInput,
    opciones: { timeoutMs: number; meta?: GenerateMeta },
  ): Promise<{ contenido: string }>;
}

export type GenerateFn = <T>(
  prompt: PromptInput,
  schema: z.ZodType<T>,
  options?: GenerateOptions,
) => Promise<GenerateResult<T>>;

export type TipoErrorProveedor =
  | "timeout"
  | "rate_limit"
  | "servidor"
  | "red"
  | "cliente"
  | "desconocido";

export class ErrorProveedor extends Error {
  readonly tipo: TipoErrorProveedor;
  readonly status?: number;

  constructor(message: string, tipo: TipoErrorProveedor, status?: number) {
    super(message);
    this.name = "ErrorProveedor";
    this.tipo = tipo;
    this.status = status;
  }
}
