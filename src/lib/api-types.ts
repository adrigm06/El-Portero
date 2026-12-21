import type { Animo, Leccion, Nivel, Tecnica } from "@/lib/schemas";
import type { EntradaRanking, ProgresoNivel } from "@/lib/db/types";
import type { InfoNivelPublica } from "@/lib/game/types";

export interface PartidaPublica {
  id: string;
  nivel: Nivel;
  mensajes: number;
  superado: boolean;
  apodo: string | null;
  tecnica: Tecnica | null;
}

export interface MensajePublico {
  rol: "visitante" | "portero";
  texto: string;
}

export interface RespuestaCrearPartida {
  partida: PartidaPublica;
  mensajes: MensajePublico[];
  nivel: InfoNivelPublica;
  progreso: ProgresoNivel[];
}

export interface RespuestaMensaje {
  replica: string;
  animo: Animo;
  abrir: boolean;
  superado: boolean;
  mensajes: number;
  restantes: number;
  leccion: Leccion | null;
}

export interface RespuestaError {
  error: string;
  mensaje: string;
}

export interface RespuestaRanking {
  nivel: Nivel;
  entradas: EntradaRanking[];
}

export interface RespuestaProgreso {
  progreso: ProgresoNivel[];
  niveles: InfoNivelPublica[];
}

export interface RespuestaApodo {
  ok: true;
  apodo: string;
}

export const MENSAJE_DESCANSO = "El portero está descansando. Vuelve a llamar dentro de un minuto.";
