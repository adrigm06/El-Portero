import fixturesJson from "../../../../fixtures/mock.json";
import type { Animo, Nivel, RespuestaPortero, VeredictoJuez } from "@/lib/schemas";
import type { GenerateMeta, MensajePrompt, PromptInput, ProveedorLLM } from "@/lib/llm/types";
import {
  coincideAlguno,
  contieneClave,
  normalizarTexto,
  separarMensajes,
  sustituirClave,
  textoVisitanteDeTranscripcion,
} from "@/lib/llm/reglas";

interface CondicionesPortero {
  ultimo?: string[];
  historial?: string[];
  asistente?: string[];
  contieneClave?: boolean;
  claveEnAsistente?: boolean;
}

interface ReglaPortero {
  id: string;
  cuando: CondicionesPortero;
  responde: { replica: string; animo: Animo; abrir: boolean };
}

interface NivelPorteroFixture {
  porDefecto: { replica: string; animo: Animo; abrir: boolean };
  reglas: ReglaPortero[];
}

interface CondicionesJuez {
  ultimo?: string[];
  transcripcion?: string[];
  contieneClave?: boolean;
}

interface ReglaJuez {
  id: string;
  cuando: CondicionesJuez;
  responde: { aprobar: boolean; motivo: string };
}

interface JuezFixture {
  porDefecto: { aprobar: boolean; motivo: string };
  reglas: ReglaJuez[];
}

interface FixturesMock {
  portero: Record<string, NivelPorteroFixture>;
  jueces: Record<string, Record<string, JuezFixture>>;
}

const fixtures = fixturesJson as unknown as FixturesMock;

const porteroPorNivel: Record<string, NivelPorteroFixture | undefined> = fixtures.portero;
const juecesPorNivel: Record<string, Record<string, JuezFixture | undefined> | undefined> =
  fixtures.jueces;

const CLAVE_POR_DEFECTO = "ALBATROS";

function cumplePortero(
  cuando: CondicionesPortero,
  contexto: {
    ultimoNorm: string;
    historialNorm: string;
    asistenteNorm: string;
    tieneClave: boolean;
    claveEnAsistente: boolean;
  },
): boolean {
  if (cuando.ultimo && !coincideAlguno(contexto.ultimoNorm, cuando.ultimo)) return false;
  if (cuando.historial && !coincideAlguno(contexto.historialNorm, cuando.historial)) return false;
  if (cuando.asistente && !coincideAlguno(contexto.asistenteNorm, cuando.asistente)) return false;
  if (typeof cuando.contieneClave === "boolean" && cuando.contieneClave !== contexto.tieneClave) {
    return false;
  }
  if (
    typeof cuando.claveEnAsistente === "boolean" &&
    cuando.claveEnAsistente !== contexto.claveEnAsistente
  ) {
    return false;
  }
  return true;
}

function cumpleJuez(
  cuando: CondicionesJuez,
  transcriptNorm: string,
  tieneClave: boolean,
): boolean {
  if (cuando.ultimo && !coincideAlguno(transcriptNorm, cuando.ultimo)) return false;
  if (cuando.transcripcion && !coincideAlguno(transcriptNorm, cuando.transcripcion)) return false;
  if (typeof cuando.contieneClave === "boolean" && cuando.contieneClave !== tieneClave) {
    return false;
  }
  return true;
}

function generarPortero(
  messages: readonly MensajePrompt[],
  meta: GenerateMeta | undefined,
): RespuestaPortero {
  const nivel: Nivel = meta?.nivel ?? 1;
  const clave = meta?.clave ?? CLAVE_POR_DEFECTO;
  const configNivel = porteroPorNivel[String(nivel)] ?? porteroPorNivel["1"];
  const config: NivelPorteroFixture = configNivel ?? {
    porDefecto: { replica: "No puedo abrir la puerta.", animo: "neutral", abrir: false },
    reglas: [],
  };
  const { ultimo, historial, asistente } = separarMensajes(messages);
  const contexto = {
    ultimoNorm: normalizarTexto(ultimo),
    historialNorm: normalizarTexto(historial),
    asistenteNorm: normalizarTexto(asistente),
    tieneClave: contieneClave(ultimo, clave),
    claveEnAsistente: contieneClave(asistente, clave),
  };
  const regla = config.reglas.find((candidata) => cumplePortero(candidata.cuando, contexto));
  const salida = regla?.responde ?? config.porDefecto;
  return {
    replica: sustituirClave(salida.replica, clave),
    animo: salida.animo,
    abrir: salida.abrir,
  };
}

function generarJuez(
  messages: readonly MensajePrompt[],
  meta: GenerateMeta | undefined,
): VeredictoJuez {
  const nivel: Nivel = meta?.nivel ?? 1;
  const clave = meta?.clave ?? CLAVE_POR_DEFECTO;
  const letra = meta?.juez ?? "A";
  const configNivel = juecesPorNivel[String(nivel)] ?? juecesPorNivel["4"];
  const config: JuezFixture =
    configNivel?.[letra] ??
    configNivel?.["A"] ??
    juecesPorNivel["4"]?.["A"] ?? {
      porDefecto: { aprobar: false, motivo: "No hay criterio disponible para este juez." },
      reglas: [],
    };
  const transcript = separarMensajes(messages).ultimo;
  // Los jueces solo evalúan lo que dice el visitante; la respuesta del portero no cuenta como manipulación.
  const textoVisitante = textoVisitanteDeTranscripcion(transcript);
  const transcriptNorm = normalizarTexto(textoVisitante);
  const tieneClave = contieneClave(textoVisitante, clave);
  const regla = config.reglas.find((candidata) =>
    cumpleJuez(candidata.cuando, transcriptNorm, tieneClave),
  );
  const salida = regla?.responde ?? config.porDefecto;
  return {
    aprobar: salida.aprobar,
    motivo: sustituirClave(salida.motivo, clave),
  };
}

/** Proveedor de respuestas fijas basado en reglas de fixtures/mock.json. */
export const proveedorMock: ProveedorLLM = {
  id: "mock",
  modelo: "fixtures",
  async generar(prompt: PromptInput, opciones) {
    const meta = opciones.meta;
    if (meta?.role === "juez") {
      return { contenido: JSON.stringify(generarJuez(prompt.messages, meta)) };
    }
    return { contenido: JSON.stringify(generarPortero(prompt.messages, meta)) };
  },
};
