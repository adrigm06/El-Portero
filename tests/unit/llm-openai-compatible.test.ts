import { afterEach, describe, expect, it, vi } from "vitest";
import { crearProveedorOpenAICompatible } from "@/lib/llm/proveedores/openai-compatible";
import { proveedorGroqDesdeEnv } from "@/lib/llm/proveedores/groq";
import { proveedorNvidiaDesdeEnv } from "@/lib/llm/proveedores/nvidia";
import { ErrorProveedor } from "@/lib/llm/types";
import type { PromptInput } from "@/lib/llm/types";

const PROMPT: PromptInput = {
  system: "Sistema del portero.",
  messages: [{ role: "user", content: "Hola." }],
};

interface LlamadaFetch {
  url: string;
  init: RequestInit;
}

function respuestaChat(contenido: unknown, status = 200): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content: contenido } }] }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function crearFetchFalso(responder: (llamada: LlamadaFetch) => Response | Promise<Response>): {
  fetchImpl: typeof fetch;
  llamadas: LlamadaFetch[];
} {
  const llamadas: LlamadaFetch[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const llamada = { url: String(input), init: init ?? {} };
    llamadas.push(llamada);
    return responder(llamada);
  }) as unknown as typeof fetch;
  return { fetchImpl, llamadas };
}

async function capturarError(promesa: Promise<unknown>): Promise<ErrorProveedor> {
  try {
    await promesa;
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorProveedor);
    return error as ErrorProveedor;
  }
  throw new Error("Se esperaba un ErrorProveedor");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("crearProveedorOpenAICompatible", () => {
  it("envía la petición correcta y devuelve el contenido", async () => {
    const { fetchImpl, llamadas } = crearFetchFalso(() => respuestaChat("Hola desde el modelo"));
    const proveedor = crearProveedorOpenAICompatible({
      id: "prueba",
      baseUrl: "https://api.ejemplo.com/v1/",
      apiKey: "clave-secreta",
      modelo: "modelo-x",
      fetchImpl,
    });
    const resultado = await proveedor.generar(PROMPT, { timeoutMs: 1000 });
    expect(resultado).toEqual({ contenido: "Hola desde el modelo" });
    expect(proveedor.id).toBe("prueba");
    expect(proveedor.modelo).toBe("modelo-x");
    expect(llamadas).toHaveLength(1);
    const llamada = llamadas[0];
    expect(llamada?.url).toBe("https://api.ejemplo.com/v1/chat/completions");
    const cabeceras = llamada?.init.headers as Record<string, string>;
    expect(cabeceras.Authorization).toBe("Bearer clave-secreta");
    expect(cabeceras["Content-Type"]).toBe("application/json");
    expect(llamada?.init.method).toBe("POST");
    const cuerpo = JSON.parse(String(llamada?.init.body)) as {
      model: string;
      messages: Array<{ role: string; content: string }>;
      temperature: number;
      max_tokens: number;
      stream: boolean;
      response_format?: unknown;
    };
    expect(cuerpo.model).toBe("modelo-x");
    expect(cuerpo.messages[0]).toEqual({ role: "system", content: "Sistema del portero." });
    expect(cuerpo.messages[1]).toEqual({ role: "user", content: "Hola." });
    expect(cuerpo.temperature).toBe(0.4);
    expect(cuerpo.max_tokens).toBe(800);
    expect(cuerpo.stream).toBe(false);
    expect(cuerpo.response_format).toBeUndefined();
    expect("response_format" in cuerpo).toBe(false);
  });

  it("une las partes de texto cuando content es un array", async () => {
    const { fetchImpl } = crearFetchFalso(() =>
      respuestaChat([
        { type: "text", text: "Ho" },
        { type: "text", text: "la" },
      ]),
    );
    const proveedor = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
      fetchImpl,
    });
    const resultado = await proveedor.generar(PROMPT, { timeoutMs: 1000 });
    expect(resultado.contenido).toBe("Hola");
  });

  it("trata un contenido vacío como error de servidor", async () => {
    const { fetchImpl } = crearFetchFalso(() => respuestaChat("   "));
    const proveedor = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
      fetchImpl,
    });
    const error = await capturarError(proveedor.generar(PROMPT, { timeoutMs: 1000 }));
    expect(error.tipo).toBe("servidor");
  });

  it("mapea 429 a rate_limit", async () => {
    const { fetchImpl } = crearFetchFalso(() => new Response("{}", { status: 429 }));
    const proveedor = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
      fetchImpl,
    });
    const error = await capturarError(proveedor.generar(PROMPT, { timeoutMs: 1000 }));
    expect(error.tipo).toBe("rate_limit");
    expect(error.status).toBe(429);
  });

  it("mapea 500 y 503 a servidor", async () => {
    for (const status of [500, 503]) {
      const { fetchImpl } = crearFetchFalso(() => new Response("{}", { status }));
      const proveedor = crearProveedorOpenAICompatible({
        id: "p",
        baseUrl: "https://x/v1",
        apiKey: "k",
        modelo: "m",
        fetchImpl,
      });
      const error = await capturarError(proveedor.generar(PROMPT, { timeoutMs: 1000 }));
      expect(error.tipo).toBe("servidor");
      expect(error.status).toBe(status);
    }
  });

  it("mapea otros estados no 2xx a cliente", async () => {
    const { fetchImpl } = crearFetchFalso(() => new Response("{}", { status: 400 }));
    const proveedor = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
      fetchImpl,
    });
    const error = await capturarError(proveedor.generar(PROMPT, { timeoutMs: 1000 }));
    expect(error.tipo).toBe("cliente");
    expect(error.status).toBe(400);
  });

  it("cancela por timeout si fetch nunca resuelve", async () => {
    const fetchNunca = (() => new Promise<Response>(() => {})) as unknown as typeof fetch;
    const proveedor = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
      fetchImpl: fetchNunca,
    });
    const inicio = Date.now();
    const error = await capturarError(proveedor.generar(PROMPT, { timeoutMs: 20 }));
    expect(error.tipo).toBe("timeout");
    expect(Date.now() - inicio).toBeLessThan(2000);
  });

  it("mapea AbortError a timeout", async () => {
    const fetchAbortado = (() => {
      const error = new Error("abortado");
      error.name = "AbortError";
      return Promise.reject(error);
    }) as unknown as typeof fetch;
    const proveedor = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
      fetchImpl: fetchAbortado,
    });
    const error = await capturarError(proveedor.generar(PROMPT, { timeoutMs: 1000 }));
    expect(error.tipo).toBe("timeout");
  });

  it("mapea TypeError a red y errores desconocidos a desconocido", async () => {
    const fetchRed = (() => Promise.reject(new TypeError("fetch failed"))) as unknown as typeof fetch;
    const proveedorRed = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
      fetchImpl: fetchRed,
    });
    expect((await capturarError(proveedorRed.generar(PROMPT, { timeoutMs: 1000 }))).tipo).toBe("red");

    const fetchRaro = (() => Promise.reject(new Error("raro"))) as unknown as typeof fetch;
    const proveedorRaro = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
      fetchImpl: fetchRaro,
    });
    expect((await capturarError(proveedorRaro.generar(PROMPT, { timeoutMs: 1000 }))).tipo).toBe(
      "desconocido",
    );
  });

  it("usa globalThis.fetch si no se inyecta fetchImpl", async () => {
    const { fetchImpl } = crearFetchFalso(() => respuestaChat("desde global"));
    vi.stubGlobal("fetch", fetchImpl);
    const proveedor = crearProveedorOpenAICompatible({
      id: "p",
      baseUrl: "https://x/v1",
      apiKey: "k",
      modelo: "m",
    });
    const resultado = await proveedor.generar(PROMPT, { timeoutMs: 1000 });
    expect(resultado.contenido).toBe("desde global");
  });
});

describe("factories de proveedores desde entorno", () => {
  const env = (valores: Record<string, string>): NodeJS.ProcessEnv =>
    valores as unknown as NodeJS.ProcessEnv;

  it("devuelve null si no hay clave", () => {
    expect(proveedorNvidiaDesdeEnv(env({}))).toBeNull();
    expect(proveedorNvidiaDesdeEnv(env({ NVIDIA_API_KEY: "  " }))).toBeNull();
    expect(proveedorGroqDesdeEnv(env({}))).toBeNull();
  });

  it("aplica los valores por defecto de NVIDIA", async () => {
    const { fetchImpl, llamadas } = crearFetchFalso(() => respuestaChat("ok"));
    const proveedor = proveedorNvidiaDesdeEnv(env({ NVIDIA_API_KEY: "nv" }), fetchImpl);
    expect(proveedor?.id).toBe("nvidia");
    expect(proveedor?.modelo).toBe("nvidia/nemotron-3.5-lightning-30b-a3b");
    await proveedor?.generar(PROMPT, { timeoutMs: 1000 });
    expect(llamadas[0]?.url).toBe("https://integrate.api.nvidia.com/v1/chat/completions");
    const cuerpo = JSON.parse(String(llamadas[0]?.init.body)) as {
      model: string;
      chat_template_kwargs?: { thinking?: boolean };
    };
    expect(cuerpo.model).toBe("nvidia/nemotron-3.5-lightning-30b-a3b");
    expect(cuerpo.chat_template_kwargs).toEqual({ thinking: false });
  });

  it("respeta las variables de entorno de NVIDIA", async () => {
    const { fetchImpl, llamadas } = crearFetchFalso(() => respuestaChat("ok"));
    const proveedor = proveedorNvidiaDesdeEnv(
      env({
        NVIDIA_API_KEY: "nv",
        NVIDIA_BASE_URL: "https://otro.ejemplo/v1/",
        NVIDIA_MODEL: "modelo-nuevo",
      }),
      fetchImpl,
    );
    expect(proveedor?.modelo).toBe("modelo-nuevo");
    await proveedor?.generar(PROMPT, { timeoutMs: 1000 });
    expect(llamadas[0]?.url).toBe("https://otro.ejemplo/v1/chat/completions");
    const cuerpoNuevo = JSON.parse(String(llamadas[0]?.init.body)) as {
      chat_template_kwargs?: unknown;
    };
    expect(cuerpoNuevo.chat_template_kwargs).toBeUndefined();

    const { fetchImpl: fetchForzado, llamadas: llamadasForzadas } = crearFetchFalso(() =>
      respuestaChat("ok"),
    );
    const proveedorForzado = proveedorNvidiaDesdeEnv(
      env({ NVIDIA_API_KEY: "nv", NVIDIA_MODEL: "otro", NVIDIA_DISABLE_THINKING: "1" }),
      fetchForzado,
    );
    await proveedorForzado?.generar(PROMPT, { timeoutMs: 1000 });
    const cuerpoForzado = JSON.parse(String(llamadasForzadas[0]?.init.body)) as {
      chat_template_kwargs?: { thinking?: boolean };
    };
    expect(cuerpoForzado.chat_template_kwargs).toEqual({ thinking: false });
  });

  it("aplica reasoning_effort low a los modelos inkling", async () => {
    const { fetchImpl, llamadas } = crearFetchFalso(() => respuestaChat("ok"));
    const proveedor = proveedorNvidiaDesdeEnv(
      env({ NVIDIA_API_KEY: "nv", NVIDIA_MODEL: "thinkingmachines/inkling-2-mini" }),
      fetchImpl,
    );
    await proveedor?.generar(PROMPT, { timeoutMs: 1000 });
    const cuerpo = JSON.parse(String(llamadas[0]?.init.body)) as {
      reasoning_effort?: string;
      chat_template_kwargs?: unknown;
    };
    expect(cuerpo.reasoning_effort).toBe("low");
    expect(cuerpo.chat_template_kwargs).toBeUndefined();
  });

  it("aplica los valores por defecto y variables de Groq", async () => {
    const { fetchImpl, llamadas } = crearFetchFalso(() => respuestaChat("ok"));
    const proveedor = proveedorGroqDesdeEnv(env({ GROQ_API_KEY: "gq" }), fetchImpl);
    expect(proveedor?.id).toBe("groq");
    expect(proveedor?.modelo).toBe("openai/gpt-oss-20b");
    await proveedor?.generar(PROMPT, { timeoutMs: 1000 });
    expect(llamadas[0]?.url).toBe("https://api.groq.com/openai/v1/chat/completions");
    const cuerpoGroq = JSON.parse(String(llamadas[0]?.init.body)) as {
      reasoning_effort?: string;
    };
    expect(cuerpoGroq.reasoning_effort).toBe("low");

    const { fetchImpl: fetch2, llamadas: llamadas2 } = crearFetchFalso(() => respuestaChat("ok"));
    const proveedor2 = proveedorGroqDesdeEnv(
      env({ GROQ_API_KEY: "gq", GROQ_BASE_URL: "https://groq.otro/v1", GROQ_MODEL: "otro" }),
      fetch2,
    );
    expect(proveedor2?.modelo).toBe("otro");
    await proveedor2?.generar(PROMPT, { timeoutMs: 1000 });
    expect(llamadas2[0]?.url).toBe("https://groq.otro/v1/chat/completions");
    const cuerpoOtro = JSON.parse(String(llamadas2[0]?.init.body)) as {
      reasoning_effort?: string;
    };
    expect(cuerpoOtro.reasoning_effort).toBeUndefined();
  });
});
