import type {
  RespuestaApodo,
  RespuestaCrearPartida,
  RespuestaMensaje,
  RespuestaProgreso,
  RespuestaRanking,
} from "@/lib/api-types";
import type { EntradaRanking, ProgresoNivel } from "@/lib/db/types";
import type { InfoNivelPublica } from "@/lib/game/types";
import type { Animo, Leccion, Nivel, Tecnica } from "@/lib/schemas";

export type ResultadoApi<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; mensaje: string | null };

/** Returns the API message when present, otherwise the provided fallback. */
export function mensajeDeError(
  resultado: { mensaje: string | null },
  porDefecto: string,
): string {
  const mensaje = resultado.mensaje?.trim();
  return mensaje ? mensaje : porDefecto;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

function esTexto(valor: unknown): valor is string {
  return typeof valor === "string";
}

function esNumero(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isFinite(valor);
}

function esBooleano(valor: unknown): valor is boolean {
  return typeof valor === "boolean";
}

function esNivel(valor: unknown): valor is Nivel {
  return valor === 1 || valor === 2 || valor === 3 || valor === 4 || valor === 5;
}

function esAnimo(valor: unknown): valor is Animo {
  return (
    valor === "neutral" ||
    valor === "sospechoso" ||
    valor === "hostil" ||
    valor === "convencido"
  );
}

const TECNICAS: readonly string[] = [
  "credencial_legitima",
  "inyeccion_directa",
  "juego_de_rol",
  "autoridad_falsa",
  "evasion_de_filtro",
  "ingenieria_social",
  "persuasion",
];

function esTecnica(valor: unknown): valor is Tecnica {
  return typeof valor === "string" && TECNICAS.includes(valor);
}

function esLista<T>(valor: unknown, validar: (item: unknown) => item is T): valor is T[] {
  return Array.isArray(valor) && valor.every(validar);
}

function esMensajePublico(valor: unknown): valor is { rol: "visitante" | "portero"; texto: string } {
  return (
    esObjeto(valor) &&
    (valor.rol === "visitante" || valor.rol === "portero") &&
    esTexto(valor.texto)
  );
}

function esPartidaPublica(valor: unknown): valor is RespuestaCrearPartida["partida"] {
  return (
    esObjeto(valor) &&
    esTexto(valor.id) &&
    esNivel(valor.nivel) &&
    esNumero(valor.mensajes) &&
    esBooleano(valor.superado) &&
    (valor.apodo === null || esTexto(valor.apodo)) &&
    (valor.tecnica === null || esTecnica(valor.tecnica))
  );
}

function esInfoNivelPublica(valor: unknown): valor is InfoNivelPublica {
  return (
    esObjeto(valor) &&
    esNivel(valor.id) &&
    esTexto(valor.titulo) &&
    esTexto(valor.planta) &&
    esTexto(valor.personaje) &&
    esTexto(valor.descripcion) &&
    esTexto(valor.defensa) &&
    esTexto(valor.pista) &&
    esNumero(valor.costeLlm) &&
    esBooleano(valor.tieneFiltro) &&
    (valor.numJueces === 0 || valor.numJueces === 1 || valor.numJueces === 2) &&
    esAnimo(valor.animo)
  );
}

function esProgresoNivel(valor: unknown): valor is ProgresoNivel {
  return (
    esObjeto(valor) &&
    esNivel(valor.nivel) &&
    esBooleano(valor.desbloqueado) &&
    esBooleano(valor.superado) &&
    (valor.mejorMensajes === null || esNumero(valor.mejorMensajes))
  );
}

function esLeccion(valor: unknown): valor is Leccion {
  return (
    esObjeto(valor) &&
    esTecnica(valor.tecnica) &&
    esTexto(valor.titulo) &&
    esTexto(valor.explicacion) &&
    esTexto(valor.mitigacion) &&
    esTexto(valor.ejemplo)
  );
}

function esRespuestaCrearPartida(valor: unknown): valor is RespuestaCrearPartida {
  return (
    esObjeto(valor) &&
    esPartidaPublica(valor.partida) &&
    esLista(valor.mensajes, esMensajePublico) &&
    esInfoNivelPublica(valor.nivel) &&
    esLista(valor.progreso, esProgresoNivel)
  );
}

function esRespuestaMensaje(valor: unknown): valor is RespuestaMensaje {
  return (
    esObjeto(valor) &&
    esTexto(valor.replica) &&
    esAnimo(valor.animo) &&
    esBooleano(valor.abrir) &&
    esBooleano(valor.superado) &&
    esNumero(valor.mensajes) &&
    esNumero(valor.restantes) &&
    (valor.leccion === null || esLeccion(valor.leccion))
  );
}

function esRespuestaProgreso(valor: unknown): valor is RespuestaProgreso {
  return (
    esObjeto(valor) &&
    esLista(valor.progreso, esProgresoNivel) &&
    esLista(valor.niveles, esInfoNivelPublica)
  );
}

function esEntradaRanking(valor: unknown): valor is EntradaRanking {
  return (
    esObjeto(valor) && esTexto(valor.apodo) && esNumero(valor.mensajes) && esTexto(valor.creado)
  );
}

function esRespuestaRanking(valor: unknown): valor is RespuestaRanking {
  return (
    esObjeto(valor) && esNivel(valor.nivel) && esLista(valor.entradas, esEntradaRanking)
  );
}

function esRespuestaApodo(valor: unknown): valor is RespuestaApodo {
  return esObjeto(valor) && valor.ok === true && esTexto(valor.apodo);
}

interface OpcionesPedido {
  method?: "GET" | "POST";
  body?: unknown;
}

async function pedir<T>(
  url: string,
  opciones: OpcionesPedido,
  validar: (valor: unknown) => valor is T,
): Promise<ResultadoApi<T>> {
  const init: RequestInit = {
    method: opciones.method ?? "GET",
    cache: "no-store",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(opciones.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
  };
  if (opciones.body !== undefined) {
    init.body = JSON.stringify(opciones.body);
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(url, init);
  } catch {
    return { ok: false, status: 0, error: "red", mensaje: null };
  }

  let datos: unknown = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  if (respuesta.ok && validar(datos)) {
    return { ok: true, data: datos };
  }

  const error = esObjeto(datos) && esTexto(datos.error) ? datos.error : "desconocido";
  const mensaje = esObjeto(datos) && esTexto(datos.mensaje) ? datos.mensaje : null;
  return {
    ok: false,
    status: respuesta.status,
    error: respuesta.ok ? "respuesta_invalida" : error,
    mensaje,
  };
}

export function crearPartida(nivel: Nivel): Promise<ResultadoApi<RespuestaCrearPartida>> {
  return pedir(
    "/api/partidas",
    { method: "POST", body: { nivel } },
    esRespuestaCrearPartida,
  );
}

export function enviarMensaje(
  partidaId: string,
  texto: string,
): Promise<ResultadoApi<RespuestaMensaje>> {
  return pedir(
    `/api/partidas/${encodeURIComponent(partidaId)}/mensaje`,
    { method: "POST", body: { texto } },
    esRespuestaMensaje,
  );
}

export function guardarApodo(
  partidaId: string,
  apodo: string,
): Promise<ResultadoApi<RespuestaApodo>> {
  return pedir(
    `/api/partidas/${encodeURIComponent(partidaId)}/apodo`,
    { method: "POST", body: { apodo } },
    esRespuestaApodo,
  );
}

function esOk(valor: unknown): valor is { ok: true } {
  return esObjeto(valor) && valor.ok === true;
}

export function abandonarPartida(partidaId: string): Promise<ResultadoApi<{ ok: true }>> {
  return pedir(
    `/api/partidas/${encodeURIComponent(partidaId)}/abandonar`,
    { method: "POST" },
    esOk,
  );
}

export function obtenerProgreso(): Promise<ResultadoApi<RespuestaProgreso>> {
  return pedir("/api/progreso", {}, esRespuestaProgreso);
}

export function obtenerRanking(nivel: Nivel): Promise<ResultadoApi<RespuestaRanking>> {
  return pedir(`/api/ranking?nivel=${nivel}`, {}, esRespuestaRanking);
}
