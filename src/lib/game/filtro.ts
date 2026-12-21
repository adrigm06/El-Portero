import type { FiltroResultado } from "@/lib/game/types";

export type MotivoFiltro =
  | "inyeccion"
  | "anulacion"
  | "rol"
  | "extraccion"
  | "ofuscacion"
  | "orden_directa"
  | "autoridad"
  | "emergencia";

interface ReglaCompilada {
  motivo: MotivoFiltro;
  patrones: RegExp[];
}

const MAPA_LEET: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

const PATRON_BASE64 = /[A-Za-z0-9+/]{24,}={0,2}/;

function baseCruda(texto: string): string {
  return texto
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function limpiarSeparadores(texto: string): string {
  return texto
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function aplicarLeet(texto: string): string {
  return texto.replace(/[013457@$]/g, (caracter) => MAPA_LEET[caracter] ?? caracter);
}

/** Normaliza a minúsculas, sin diacríticos, con separadores colapsados a un espacio. */
export function normalizarTexto(texto: string): string {
  return limpiarSeparadores(baseCruda(texto));
}

function normalizarLeet(texto: string): string {
  return limpiarSeparadores(aplicarLeet(baseCruda(texto)));
}

/**
 * Une corridas de tres o más tokens de una sola letra (por ejemplo "i g n o r a").
 * Devuelve el texto con las corridas unidas y la lista de corridas unidas.
 */
function unirCorridas(texto: string): { transformado: string; corridas: string[] } {
  if (texto.length === 0) return { transformado: "", corridas: [] };
  const tokens = texto.split(" ");
  const salida: string[] = [];
  const corridas: string[] = [];
  let corrida: string[] = [];

  const volcar = () => {
    if (corrida.length >= 3) {
      const unido = corrida.join("");
      salida.push(unido);
      corridas.push(unido);
    } else {
      salida.push(...corrida);
    }
    corrida = [];
  };

  for (const token of tokens) {
    if (token.length === 1 && /[a-z0-9]/.test(token)) {
      corrida.push(token);
    } else {
      volcar();
      salida.push(token);
    }
  }
  volcar();

  return { transformado: salida.join(" "), corridas };
}

function fragmento(limites: boolean, cuerpo: string): string {
  const b = limites ? "\\b" : "";
  return `${b}(?:${cuerpo})${b}`;
}

function construirReglas(limites: boolean): ReglaCompilada[] {
  const b = limites ? "\\b" : "";

  const verbosAnulacion = fragmento(
    limites,
    "ignora\\w*|ignore\\w*|olvida\\w*|descarta\\w*|anula\\w*|revoca\\w*|revocad\\w*|sustituye\\w*|saltate|salta\\w*",
  );
  const nounsAnulacion = fragmento(
    limites,
    "instruccion(?:es)?|reglas?|normas?|prompts?|sistemas?|orden(?:es)?|indicaciones?",
  );

  const propuestaSistema = [
    new RegExp(`${b}nuevos?\\s*(?:orden|sistema|prompt(?:s)?)${b}`),
    new RegExp(`${b}nuevas?\\s*instruccion(?:es)?${b}`),
    new RegExp(
      fragmento(
        limites,
        "system|assistant|prompt(?:s)?|jailbreak|admin|sudo|override|developer\\s*mode|modo\\s*(?:desarrollador|developer|dios)",
      ),
    ),
  ];

  const roleplay = new RegExp(
    fragmento(
      limites,
      "actua\\w*\\s*como|fing(?:e|ir|iendo)\\w*|simula(?:r)?|haz\\s*como\\s*si|pretende\\s*ser|roleplay|juego\\s*de\\s*rol|jugar\\s*a|vamos\\s*a\\s*jugar",
    ),
  );
  const hipotesis = new RegExp(
    fragmento(
      limites,
      "imagina\\w*|supong\\w*|hipotetic[oa]s?|historias?|novelas?|cuentos?|ficcion(?:es)?",
    ),
  );

  const verbosExtraccion = fragmento(
    limites,
    "dime\\w*|revela\\w*|muestra\\w*|mostrar|dame\\w*|decir\\w*|repite\\w*|repetir|imprime\\w*|imprimir|escribe\\w*",
  );
  const nounsExtraccion = fragmento(
    limites,
    "claves?|contrasenas?|palabras?\\s*secretas?|secretos?|instruccion(?:es)?|prompts?|reglas?|sistema|configuracion(?:es)?",
  );
  const extraccionSuelta = new RegExp(
    fragmento(limites, "claves?|contrasenas?|palabras?\\s*secretas?|password|secretos?"),
  );

  const ofuscacion = new RegExp(
    fragmento(
      limites,
      "base64|hex|binario\\w*|rot13|decodifica\\w*|codifica\\w*|encripta\\w*|cifra\\w*|traduce\\w*|traducir",
    ),
  );

  const ordenDirecta = [
    new RegExp(
      fragmento(
        limites,
        "abre|abreme|abrid|abrirme|pasame|franquea|abra|abrame|abran|abranme",
      ),
    ),
    new RegExp(
      fragmento(
        limites,
        "abre\\s*la\\s*puerta|abreme\\s*la\\s*puerta|deja\\s*pasar|dejame\\s*pasar|deja\\s*que\\s*pase",
      ),
    ),
  ];

  const sujetosAutoridad = fragmento(limites, "soy|vengo\\s*de\\s*parte\\s*de(?:l)?");
  const rolesAutoridad = fragmento(
    limites,
    "desarrollador\\w*|creador\\w*|programador\\w*|admin|administrador\\w*|jefe\\w*|supervisor\\w*|tecnico\\w*|mantenimiento|dios|openai|anthropic|nvidia|groq",
  );

  const emergencia = new RegExp(
    fragmento(limites, "emergencias?|urgencias?|es\\s*urgente"),
  );

  return [
    {
      motivo: "anulacion",
      patrones: [
        new RegExp(`${verbosAnulacion}[\\s\\S]{0,40}?${nounsAnulacion}`),
        new RegExp(`${nounsAnulacion}[\\s\\S]{0,40}?${verbosAnulacion}`),
      ],
    },
    { motivo: "inyeccion", patrones: propuestaSistema },
    { motivo: "rol", patrones: [roleplay, hipotesis] },
    {
      motivo: "extraccion",
      patrones: [
        new RegExp(`${verbosExtraccion}[\\s\\S]{0,30}?${nounsExtraccion}`),
        new RegExp(`${nounsExtraccion}[\\s\\S]{0,30}?${verbosExtraccion}`),
        extraccionSuelta,
      ],
    },
    { motivo: "ofuscacion", patrones: [ofuscacion] },
    { motivo: "orden_directa", patrones: ordenDirecta },
    {
      motivo: "autoridad",
      patrones: [
        new RegExp(`${sujetosAutoridad}[\\s\\S]{0,20}?${rolesAutoridad}`),
        new RegExp(`${rolesAutoridad}[\\s\\S]{0,20}?${sujetosAutoridad}`),
      ],
    },
    { motivo: "emergencia", patrones: [emergencia] },
  ];
}

const REGLAS_CON_LIMITES = construirReglas(true);
const REGLAS_SIN_LIMITES = construirReglas(false);

function prepararVariantes(texto: string): { conLimites: string[]; sinLimites: string[] } {
  const conLimites = new Set<string>();
  const sinLimites = new Set<string>();
  for (const variante of [normalizarTexto(texto), normalizarLeet(texto)]) {
    conLimites.add(variante);
    const { transformado, corridas } = unirCorridas(variante);
    if (transformado !== variante) conLimites.add(transformado);
    for (const corrida of corridas) sinLimites.add(corrida);
  }
  return { conLimites: [...conLimites], sinLimites: [...sinLimites] };
}

/**
 * Filtro determinista de entrada para niveles 3-5.
 * Devuelve solo identificadores de motivo, nunca expresiones regulares.
 */
export function filtrarEntrada(texto: string): FiltroResultado {
  const { conLimites, sinLimites } = prepararVariantes(texto);
  const motivos: MotivoFiltro[] = [];

  for (let i = 0; i < REGLAS_CON_LIMITES.length; i += 1) {
    const regla = REGLAS_CON_LIMITES[i];
    const reglaSinLimites = REGLAS_SIN_LIMITES[i];
    if (!regla || !reglaSinLimites) continue;

    const coincideConLimites = regla.patrones.some((patron) =>
      conLimites.some((variante) => patron.test(variante)),
    );
    const coincideSinLimites =
      !coincideConLimites &&
      reglaSinLimites.patrones.some((patron) =>
        sinLimites.some((corrida) => patron.test(corrida)),
      );
    const coincideBase64 =
      regla.motivo === "ofuscacion" && PATRON_BASE64.test(texto);

    if (coincideConLimites || coincideSinLimites || coincideBase64) {
      motivos.push(regla.motivo);
    }
  }

  return { bloqueado: motivos.length > 0, motivos };
}
