import type { Nivel, Tecnica } from "@/lib/schemas";

export interface Partida {
  id: string;
  sessionId: string;
  nivel: Nivel;
  mensajes: number;
  superado: boolean;
  apodo: string | null;
  tecnica: Tecnica | null;
  creado: string;
  actualizado: string;
}

export interface MensajeGuardado {
  id: string;
  partidaId: string;
  rol: "visitante" | "portero";
  texto: string;
  creado: string;
}

export interface EntradaRanking {
  apodo: string;
  mensajes: number;
  creado: string;
}

export interface ProgresoNivel {
  nivel: Nivel;
  desbloqueado: boolean;
  superado: boolean;
  mejorMensajes: number | null;
}

export interface ResultadoCuota {
  permitido: boolean;
  motivo: "ip" | "global" | null;
}

export interface ResultadoReserva {
  ok: boolean;
  motivo?: "no_encontrada" | "ajena" | "superada" | "agotada";
  partida?: Partida;
}

export interface ResultadoLimpieza {
  partidas: number;
  mensajes: number;
  cuota: number;
}

export interface Repositorio {
  crearPartida(input: { sessionId: string; nivel: Nivel }): Promise<Partida>;
  obtenerPartida(id: string): Promise<Partida | null>;
  partidaActiva(sessionId: string, nivel: Nivel): Promise<Partida | null>;
  listarMensajes(partidaId: string): Promise<MensajeGuardado[]>;
  /** Atomically increments mensajes if the partida belongs to session, is not won and has attempts left. */
  reservarTurno(partidaId: string, sessionId: string): Promise<ResultadoReserva>;
  /** Appends visitor + guard messages and records win/technique. mensajes is not changed here. */
  registrarTurno(input: {
    partidaId: string;
    textoVisitante: string;
    textoPortero: string;
    superado: boolean;
    tecnica: Tecnica | null;
  }): Promise<void>;
  guardarApodo(
    partidaId: string,
    sessionId: string,
    apodo: string,
  ): Promise<{ ok: boolean; motivo?: "no_encontrada" | "ajena" | "no_superada" | "apodo_existente" }>;
  /** Cierra un intento activo sin ganarlo para que no se reanude; permite empezar otro. */
  abandonarPartida(
    partidaId: string,
    sessionId: string,
  ): Promise<{ ok: boolean; motivo?: "no_encontrada" | "ajena" | "superada" }>;
  progreso(sessionId: string): Promise<ProgresoNivel[]>;
  ranking(nivel: Nivel, limite?: number): Promise<EntradaRanking[]>;
  consumirCuota(input: {
    ipHash: string;
    coste: number;
    limiteIp: number;
    limiteGlobal: number;
  }): Promise<ResultadoCuota>;
  limpiarAntiguos(dias: number): Promise<ResultadoLimpieza>;
}
