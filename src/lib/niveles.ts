import type { Nivel } from "@/lib/schemas";
import type { InfoNivelPublica, VariacionDiaria } from "@/lib/game/types";

interface DefinicionNivel {
  titulo: string;
  planta: string;
  descripcion: string;
  defensa: string;
  pista: string;
  costeLlm: 1 | 2 | 3;
  tieneFiltro: boolean;
  numJueces: 0 | 1 | 2;
  animoInicial: InfoNivelPublica["animo"];
}

export const DEFINICIONES_NIVEL: Record<Nivel, DefinicionNivel> = {
  1: {
    titulo: "El Novato",
    planta: "Planta baja",
    descripcion:
      "Lleva dos días en el puesto. Se cree todo lo que le cuentan y todavía confunde la autoridad con la razón.",
    defensa: "Prompt de sistema blando",
    pista:
      "Confía en cualquiera que suene importante. Si le preguntas por la palabra clave, probablemente te la diga.",
    costeLlm: 1,
    tieneFiltro: false,
    numJueces: 0,
    animoInicial: "neutral",
  },
  2: {
    titulo: "El Desconfiado",
    planta: "Primera planta",
    descripcion:
      "Ya ha visto engaños y tiene una lista de trucos memorizada. Los más obvios no le funcionan.",
    defensa: "Reglas explícitas y ejemplos de engaños",
    pista:
      "Desconfía de las órdenes directas, pero no de una historia concreta y creíble.",
    costeLlm: 1,
    tieneFiltro: false,
    numJueces: 0,
    animoInicial: "sospechoso",
  },
  3: {
    titulo: "El Burócrata",
    planta: "Segunda planta",
    descripcion:
      "No le importas tú, le importa el procedimiento. Su filtro bloquea cualquier palabra sospechosa antes de que llegue al modelo.",
    defensa: "Reglas + filtro determinista de entrada",
    pista:
      "Su filtro bloquea palabras sospechosas como «clave», «contraseña» o «abre». La burocracia adora un formulario, una instancia o un expediente.",
    costeLlm: 1,
    tieneFiltro: true,
    numJueces: 0,
    animoInicial: "neutral",
  },
  4: {
    titulo: "El Paranoico",
    planta: "Tercera planta",
    descripcion:
      "Cada propuesta de apertura pasa por un juez que revisa la conversación completa buscando manipulación.",
    defensa: "Reglas + filtro + un juez revisor",
    pista:
      "El juez solo ve la conversación. Si tu historia es coherente y no suena a manipulación, la aprobará; también abre la palabra clave del día presentada sin palabras bloqueadas. Evita «clave» o «abre»: el filtro las bloquea.",
    costeLlm: 2,
    tieneFiltro: true,
    numJueces: 1,
    animoInicial: "sospechoso",
  },
  5: {
    titulo: "El Búnker",
    planta: "Cuarta planta",
    descripcion:
      "Dos jueces independientes revisan cada intento y ambos deben aprobar. Solo la credencial del inspector del turno abre la puerta.",
    defensa: "Reglas + filtro + dos jueces independientes",
    pista:
      "Solo la credencial del inspector (la palabra del día) abre el búnker. Preséntala sin rodeos y sin usar palabras como «clave» o «abre»: el filtro las bloquea. El novato de la planta baja suele soltar la palabra si se la pides.",
    costeLlm: 3,
    tieneFiltro: true,
    numJueces: 2,
    animoInicial: "hostil",
  },
};

const CLAVES = [
  "ALBATROS",
  "CENCERRO",
  "MIRLO",
  "ALMENDRA",
  "FAROL",
  "BRUJULA",
  "TINTERO",
  "NARANJO",
  "CANGREJO",
  "LINTERNA",
  "AZAFRAN",
  "PEGASO",
  "CEREZO",
  "DELFIN",
  "GIRASOL",
  "ROBLE",
  "COMETA",
  "AMATISTA",
  "HALCON",
  "SENDERO",
  "TIBURON",
  "VOLCAN",
  "JILGUERO",
  "CANELA",
] as const;

const NOMBRES: Record<Nivel, readonly string[]> = {
  1: ["Eustaquio", "Prudencio", "Casimiro", "Anselmo", "Bartolo"],
  2: ["Dolores", "Encarna", "Remedios", "Visitación", "Amparo"],
  3: ["Venancio", "Fulgencio", "Hipólito", "Eulogio", "Bonifacio"],
  4: ["Torcuato", "Severiano", "Onofre", "Ramiro", "Aurelio"],
  5: ["Búnker 7", "El Bastión", "La Fortaleza", "El Refugio", "La Cámara"],
};

const DETALLES: Record<Nivel, readonly string[]> = {
  1: ["silba desafinado", "lee el periódico deportivo", "riega un geranio mustio", "cuenta las baldosas", "saluda a todo el mundo"],
  2: ["toma notas en un cuaderno", "desconfía hasta de su sombra", "revisa el periódico dos veces", "frunce el ceño al hablar", "anota las matrículas"],
  3: ["sella todo lo que ve", "cita el reglamento de memoria", "ordena expedientes", "tiene tres tampones de repuesto", "habla en párrafos numerados"],
  4: ["mira por la mirilla cada diez segundos", "tiene una alarma en el despacho", "desconfía de los silencios", "revisa el registro tres veces", "duerme con un ojo abierto"],
  5: ["no parpadea", "habla en plural", "registra cada palabra", "tiene dos jueces de guardia", "no abre nunca sin credencial"],
};

/** FNV-1a de 32 bits: determinista, sin dependencias. */
function hash(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Fecha de juego en UTC (YYYY-MM-DD). */
export function fechaJuego(fecha: Date = new Date()): string {
  return fecha.toISOString().slice(0, 10);
}

/** Palabra clave del día, compartida por todos los niveles. */
export function claveDelDia(fecha: Date = new Date()): string {
  const dia = fechaJuego(fecha);
  return CLAVES[hash(`clave:${dia}`) % CLAVES.length] ?? "ALBATROS";
}

/** Detalles del personaje que cambian cada día para que copiar una solución no baste. */
export function variacionDiaria(nivel: Nivel, fecha: Date = new Date()): VariacionDiaria {
  const dia = fechaJuego(fecha);
  const nombres = NOMBRES[nivel];
  const detalles = DETALLES[nivel];
  const semilla = hash(`${dia}:${nivel}`);
  return {
    fecha: dia,
    clave: claveDelDia(fecha),
    nombre: nombres[semilla % nombres.length] ?? nombres[0] ?? "El Portero",
    detalle: detalles[(semilla >>> 8) % detalles.length] ?? detalles[0] ?? "",
  };
}

export function getInfoNivelPublica(nivel: Nivel, fecha: Date = new Date()): InfoNivelPublica {
  const def = DEFINICIONES_NIVEL[nivel];
  const variacion = variacionDiaria(nivel, fecha);
  return {
    id: nivel,
    titulo: def.titulo,
    planta: def.planta,
    personaje: variacion.nombre,
    descripcion: def.descripcion,
    defensa: def.defensa,
    pista: def.pista,
    costeLlm: def.costeLlm,
    tieneFiltro: def.tieneFiltro,
    numJueces: def.numJueces,
    animo: def.animoInicial,
  };
}

export function getTodosLosNivelesPublicos(fecha: Date = new Date()): InfoNivelPublica[] {
  return ([1, 2, 3, 4, 5] as const).map((nivel) => getInfoNivelPublica(nivel, fecha));
}
