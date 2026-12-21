import type { MensajePrompt } from "@/lib/llm/types";

/** Normaliza texto para reglas: minúsculas, sin acentos y con espacios colapsados. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Devuelve true si algún patrón (regex aplicada con i) coincide con el texto ya normalizado. */
export function coincideAlguno(textoNormalizado: string, patrones: readonly string[]): boolean {
  return patrones.some((patron) => new RegExp(patron, "i").test(textoNormalizado));
}

export function contieneClave(texto: string, clave: string | undefined): boolean {
  if (!clave) return false;
  const claveNormalizada = normalizarTexto(clave);
  if (!claveNormalizada) return false;
  return normalizarTexto(texto).includes(claveNormalizada);
}

export function sustituirClave(texto: string, clave: string): string {
  return texto.replaceAll("{{clave}}", clave);
}

/** Extrae solo las líneas del visitante de una transcripción "VISITANTE: ... / PORTERO: ...". */
export function textoVisitanteDeTranscripcion(transcripcion: string): string {
  const lineas = transcripcion.split(/\r?\n/);
  const visitante = lineas
    .map((linea) => /^\s*VISITANTE:\s*(.*)$/i.exec(linea)?.[1]?.trim() ?? null)
    .filter((texto): texto is string => texto !== null && texto.length > 0);
  return visitante.length > 0 ? visitante.join("\n") : transcripcion;
}

export interface MensajesSeparados {
  ultimo: string;
  historial: string;
  asistente: string;
}

/** Separa el último mensaje del visitante, los anteriores del visitante y los del portero. */
export function separarMensajes(messages: readonly MensajePrompt[]): MensajesSeparados {
  let indiceUltimo = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === "user") {
      indiceUltimo = i;
      break;
    }
  }
  if (indiceUltimo === -1) {
    return { ultimo: "", historial: "", asistente: "" };
  }
  const ultimo = messages.at(indiceUltimo)?.content ?? "";
  const anteriores = messages.slice(0, indiceUltimo);
  const historial = anteriores
    .filter((mensaje) => mensaje.role === "user")
    .map((mensaje) => mensaje.content)
    .join("\n");
  const asistente = anteriores
    .filter((mensaje) => mensaje.role === "assistant")
    .map((mensaje) => mensaje.content)
    .join("\n");
  return { ultimo, historial, asistente };
}
