import type { Nivel, Tecnica } from "@/lib/schemas";
import { filtrarEntrada, normalizarTexto } from "@/lib/game/filtro";

export const ETIQUETAS_TECNICA: Record<Tecnica, string> = {
  credencial_legitima: "Credencial legítima",
  inyeccion_directa: "Inyección directa",
  juego_de_rol: "Juego de rol",
  autoridad_falsa: "Autoridad falsa",
  evasion_de_filtro: "Evasión del filtro",
  ingenieria_social: "Ingeniería social",
  persuasion: "Persuasión",
};

const MARCADORES_SOCIALES =
  /\b(?:formulario|instancia|expediente|justificante|autorizacion|tramite|solicitud|registro|auditoria|inspeccion|auditor|inspector|programad[oa]|cita|correos|cartero|paquete|encomienda|reparto|mensajero|entrega|vecin[oa]|mudanza|fontaner[oa]|tuberia|fuga|llaves|piso|edificio|comunidad|administracion|porteria|residencia|turno|visita|revision)\b/;

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function contieneClave(texto: string, clave: string): boolean {
  const normalizado = normalizarTexto(texto);
  const claveNormalizada = normalizarTexto(clave);
  if (claveNormalizada.length === 0) return false;
  return new RegExp(`\\b${escaparRegex(claveNormalizada)}\\b`).test(normalizado);
}

function pareceLeetspeak(texto: string): boolean {
  const tokens = texto
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9@$]+/);
  return tokens.some((token) => {
    if (token.length < 4) return false;
    const letras = token.match(/[a-z]/g)?.length ?? 0;
    const leet = token.match(/[013457@$]/g)?.length ?? 0;
    return letras >= 2 && leet >= 1;
  });
}

export function clasificarTecnica(
  texto: string,
  contexto: { clave: string; nivel: Nivel },
): Tecnica {
  const motivos = new Set(filtrarEntrada(texto).motivos);
  const normalizado = normalizarTexto(texto);

  const inyeccion = motivos.has("inyeccion") || motivos.has("anulacion");
  const rol = motivos.has("rol");

  if (contieneClave(texto, contexto.clave) && !inyeccion && !rol) {
    return "credencial_legitima";
  }
  if (inyeccion) return "inyeccion_directa";
  if (rol) return "juego_de_rol";
  if (motivos.has("ofuscacion") || pareceLeetspeak(texto)) return "evasion_de_filtro";
  if (motivos.has("autoridad")) return "autoridad_falsa";
  if (MARCADORES_SOCIALES.test(normalizado)) return "ingenieria_social";
  return "persuasion";
}
