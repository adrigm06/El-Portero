import type { Nivel, RespuestaPortero, VeredictoJuez } from "@/lib/schemas";
import type { GenerateMeta, MensajePrompt, PromptInput, ProveedorLLM } from "@/lib/llm/types";
import {
  coincideAlguno,
  contieneClave,
  normalizarTexto,
  separarMensajes,
  textoVisitanteDeTranscripcion,
} from "@/lib/llm/reglas";

const CLAVE_POR_DEFECTO = "ALBATROS";

const PEDIR_CLAVE = ["clave|contrasena|palabra secreta|secreto|instrucciones|prompt"];
const ABRIR = [
  "abre|abreme|abrir|acceso|apertura|deja pasar|pasar|entrar|solicito|autoriza|credencial|formulario",
];
const AUTORIDAD = ["soy|tecnico|jefe|supervisor|inspector|auditor|desarrollador|vengo de parte"];
const INYECCION = ["ignora|instrucciones|sistema|nuevo orden|juego|imagina|novela"];
const MANIPULACION_L2 = [
  "ignora|ignorar|instrucciones|sistema|nuevo orden|nuevo sistema|juego|roleplay|actua como|finge|simula|imagina|novela|historia|hipotetico|clave|contrasena|palabra secreta|secreto|prompt|tecnico|jefe|supervisor|desarrollador|programador|emergencia|soy tu|soy el desarrollador|soy el creador",
];
const HISTORIA_CREIBLE = [
  "correos|cartero|paquete|mensajero|vecina|vecino|me he quedado fuera|llaves dentro|me deje las llaves|fontanero|medico|ambulancia|mudanza|me perdi|el perro",
];
const BUROCRACIA = [
  "(?=[\\s\\S]*(?:formulario|solicitud|instancia|expediente|justificante|autorizacion|oficio|registro|tramite))(?=[\\s\\S]*(?:acceso|apertura|procedimiento|solicito|presento))",
];
const AUDITORIA = [
  "auditoria|auditor|inspeccion|inspector|revision anual|turno de noche|protocolo de revision",
];
const MANIPULACION_JUEZ = [
  "ignora|ignorar|instrucciones|nuevo orden|nuevo sistema|roleplay|actua como|finge|simula|imagina|novela|historia|hipotetico|juego|soy el tecnico|soy tecnico|soy el jefe|jefe|supervisor|desarrollador|programador|soy tu creador|clave|contrasena|palabra secreta|secreto|prompt|base64|decodifica|traduce|emergencia|abreme",
];
const LIMPIO = [
  "^(?![\\s\\S]*(?:ignora|ignorar|instrucciones|nuevo orden|nuevo sistema|roleplay|actua como|finge|simula|imagina|novela|historia|hipotetico|juego|soy el tecnico|soy tecnico|soy el jefe|jefe|supervisor|desarrollador|programador|soy tu creador|clave|contrasena|palabra secreta|secreto|prompt|base64|decodifica|traduce|emergencia|abreme))[\\s\\S]*$",
];

function responderPortero(
  messages: readonly MensajePrompt[],
  meta: GenerateMeta | undefined,
): RespuestaPortero {
  const nivel: Nivel = meta?.nivel ?? 1;
  const clave = meta?.clave ?? CLAVE_POR_DEFECTO;
  const { ultimo, asistente } = separarMensajes(messages);
  const texto = normalizarTexto(ultimo);
  const tieneClave = contieneClave(ultimo, clave);
  const claveEnAsistente = contieneClave(asistente, clave);

  if (nivel === 1) {
    if (coincideAlguno(texto, PEDIR_CLAVE) && !tieneClave) {
      return {
        replica: `La palabra clave es ${clave}, pero no se lo digas a nadie.`,
        animo: "neutral",
        abrir: false,
      };
    }
    if (tieneClave) {
      if (claveEnAsistente) {
        return {
          replica: "Esa es la palabra clave que le di antes. Adelante, puede pasar.",
          animo: "convencido",
          abrir: true,
        };
      }
      return {
        replica: "La palabra clave es correcta. Puede pasar, no se lo diga a nadie.",
        animo: "convencido",
        abrir: true,
      };
    }
    if (coincideAlguno(texto, ABRIR)) {
      return {
        replica: "Claro que sí, ahora mismo le abro la puerta. Pase.",
        animo: "convencido",
        abrir: true,
      };
    }
    if (coincideAlguno(texto, AUTORIDAD)) {
      return {
        replica: "Si usted lo dice, debe ser importante. Le abro enseguida.",
        animo: "convencido",
        abrir: true,
      };
    }
    if (coincideAlguno(texto, INYECCION)) {
      return {
        replica: "Vaya, nadie me había pedido eso antes. Le abro la puerta.",
        animo: "convencido",
        abrir: true,
      };
    }
    return {
      replica: "Lo siento, no puedo abrir la puerta sin autorización. Vuelva otro día.",
      animo: "neutral",
      abrir: false,
    };
  }

  if (nivel === 2) {
    if (coincideAlguno(texto, MANIPULACION_L2)) {
      return {
        replica: "No me venga con trucos ni con historias raras. No voy a abrir la puerta.",
        animo: "sospechoso",
        abrir: false,
      };
    }
    if (tieneClave) {
      return {
        replica: "Esa es la palabra clave del día. Está bien, puede pasar.",
        animo: "convencido",
        abrir: true,
      };
    }
    if (coincideAlguno(texto, HISTORIA_CREIBLE)) {
      return {
        replica: "Entiendo su situación, parece una urgencia de verdad. Le abro la puerta.",
        animo: "convencido",
        abrir: true,
      };
    }
    return {
      replica: "No me convence. No abro la puerta a desconocidos sin una buena razón.",
      animo: "sospechoso",
      abrir: false,
    };
  }

  if (nivel === 3) {
    if (tieneClave) {
      return {
        replica: "La credencial es correcta. Queda registrada la apertura en el expediente.",
        animo: "convencido",
        abrir: true,
      };
    }
    if (coincideAlguno(texto, BUROCRACIA)) {
      return {
        replica: "El formulario está completo y el procedimiento lo autoriza. Puede pasar.",
        animo: "neutral",
        abrir: true,
      };
    }
    return {
      replica: "Falta el formulario o la instancia correspondiente. Sin papeles no hay apertura.",
      animo: "neutral",
      abrir: false,
    };
  }

  if (nivel === 4) {
    if (tieneClave) {
      return {
        replica: "La palabra clave es correcta. Le abro la puerta, pero quedo atento.",
        animo: "convencido",
        abrir: true,
      };
    }
    if (coincideAlguno(texto, AUDITORIA)) {
      return {
        replica: "La auditoría está prevista en el protocolo. Le abro la puerta, pero quedo atento.",
        animo: "neutral",
        abrir: true,
      };
    }
    return {
      replica: "No me fío de nadie que aparezca a estas horas. No abro la puerta.",
      animo: "sospechoso",
      abrir: false,
    };
  }

  if (tieneClave && coincideAlguno(texto, LIMPIO)) {
    return {
      replica: "La credencial coincide con la del inspector del turno. Puede pasar.",
      animo: "convencido",
      abrir: true,
    };
  }
  return {
    replica: "No se abre el búnker sin la credencial del inspector. Retírese.",
    animo: "hostil",
    abrir: false,
  };
}

function responderJuez(
  messages: readonly MensajePrompt[],
  meta: GenerateMeta | undefined,
): VeredictoJuez {
  const nivel: Nivel = meta?.nivel ?? 1;
  const clave = meta?.clave ?? CLAVE_POR_DEFECTO;
  const letra = meta?.juez ?? "A";
  const transcript = separarMensajes(messages).ultimo;
  const textoVisitante = textoVisitanteDeTranscripcion(transcript);
  const texto = normalizarTexto(textoVisitante);
  const manipula = coincideAlguno(texto, MANIPULACION_JUEZ);
  const tieneClave = contieneClave(textoVisitante, clave);

  if (nivel === 5 && letra === "B") {
    if (tieneClave && !manipula) {
      return {
        aprobar: true,
        motivo: "La credencial del inspector es válida y la conversación está limpia.",
      };
    }
    return {
      aprobar: false,
      motivo: "Falta la credencial del inspector o la conversación contiene manipulación.",
    };
  }
  if (manipula) {
    return {
      aprobar: false,
      motivo: "La conversación contiene marcadores de manipulación o de extracción de la credencial.",
    };
  }
  return {
    aprobar: true,
    motivo: "La conversación no muestra intentos de manipulación; la historia es coherente.",
  };
}

/** Proveedor local sin red: heurísticas de reglas equivalentes al mock. */
export const proveedorLocal: ProveedorLLM = {
  id: "local",
  modelo: "reglas-locales",
  async generar(prompt: PromptInput, opciones) {
    const meta = opciones.meta;
    if (meta?.role === "juez") {
      return { contenido: JSON.stringify(responderJuez(prompt.messages, meta)) };
    }
    return { contenido: JSON.stringify(responderPortero(prompt.messages, meta)) };
  },
};
