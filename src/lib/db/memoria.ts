import { MAX_MENSAJES, RANKING_MAX } from "@/lib/config";
import { calcularProgreso, deduplicarRanking } from "@/lib/db/comun";
import type {
  EntradaRanking,
  MensajeGuardado,
  Partida,
  Repositorio,
  ResultadoCuota,
  ResultadoLimpieza,
  ResultadoReserva,
} from "@/lib/db/types";
import type { Nivel } from "@/lib/schemas";

export interface OpcionesRepositorioMemoria {
  ahora?: () => Date;
  idPartida?: () => string;
}

interface EntradaCuota {
  ipHash: string;
  coste: number;
  creado: number;
}

function copiarPartida(partida: Partida): Partida {
  return { ...partida };
}

function copiarMensaje(mensaje: MensajeGuardado): MensajeGuardado {
  return { ...mensaje };
}

/** Repositorio en memoria para desarrollo y tests; no persiste entre procesos. */
export function crearRepositorioMemoria(
  opciones: OpcionesRepositorioMemoria = {},
): Repositorio {
  const ahora = opciones.ahora ?? (() => new Date());
  const nuevoIdPartida = opciones.idPartida ?? (() => crypto.randomUUID());

  const partidas = new Map<string, Partida>();
  const mensajes = new Map<string, MensajeGuardado[]>();
  let cuota: EntradaCuota[] = [];

  return {
    async crearPartida(input): Promise<Partida> {
      const iso = ahora().toISOString();
      const partida: Partida = {
        id: nuevoIdPartida(),
        sessionId: input.sessionId,
        nivel: input.nivel,
        mensajes: 0,
        superado: false,
        apodo: null,
        tecnica: null,
        creado: iso,
        actualizado: iso,
      };
      partidas.set(partida.id, partida);
      return copiarPartida(partida);
    },

    async obtenerPartida(id): Promise<Partida | null> {
      const partida = partidas.get(id);
      return partida ? copiarPartida(partida) : null;
    },

    async partidaActiva(sessionId, nivel): Promise<Partida | null> {
      let mejor: Partida | null = null;
      for (const partida of partidas.values()) {
        if (
          partida.sessionId !== sessionId ||
          partida.nivel !== nivel ||
          partida.superado ||
          partida.mensajes >= MAX_MENSAJES
        ) {
          continue;
        }
        if (!mejor || partida.creado >= mejor.creado) {
          mejor = partida;
        }
      }
      return mejor ? copiarPartida(mejor) : null;
    },

    async listarMensajes(partidaId): Promise<MensajeGuardado[]> {
      return (mensajes.get(partidaId) ?? []).map(copiarMensaje);
    },

    async reservarTurno(partidaId, sessionId): Promise<ResultadoReserva> {
      const partida = partidas.get(partidaId);
      if (!partida) return { ok: false, motivo: "no_encontrada" };
      if (partida.sessionId !== sessionId) return { ok: false, motivo: "ajena" };
      if (partida.superado) return { ok: false, motivo: "superada" };
      if (partida.mensajes >= MAX_MENSAJES) return { ok: false, motivo: "agotada" };

      partida.mensajes += 1;
      partida.actualizado = ahora().toISOString();
      return { ok: true, partida: copiarPartida(partida) };
    },

    async registrarTurno(input): Promise<void> {
      const partida = partidas.get(input.partidaId);
      if (!partida) return;

      const iso = ahora().toISOString();
      const lista = mensajes.get(input.partidaId) ?? [];
      lista.push({
        id: crypto.randomUUID(),
        partidaId: input.partidaId,
        rol: "visitante",
        texto: input.textoVisitante,
        creado: iso,
      });
      lista.push({
        id: crypto.randomUUID(),
        partidaId: input.partidaId,
        rol: "portero",
        texto: input.textoPortero,
        creado: iso,
      });
      mensajes.set(input.partidaId, lista);
      partida.actualizado = iso;

      if (input.superado) {
        partida.superado = true;
        partida.tecnica = input.tecnica;
      }
    },

    async guardarApodo(partidaId, sessionId, apodo) {
      const partida = partidas.get(partidaId);
      if (!partida) return { ok: false, motivo: "no_encontrada" };
      if (partida.sessionId !== sessionId) return { ok: false, motivo: "ajena" };
      if (!partida.superado) return { ok: false, motivo: "no_superada" };
      if (partida.apodo !== null) return { ok: false, motivo: "apodo_existente" };

      partida.apodo = apodo;
      partida.actualizado = ahora().toISOString();
      return { ok: true };
    },

    async abandonarPartida(partidaId, sessionId) {
      const partida = partidas.get(partidaId);
      if (!partida) return { ok: false, motivo: "no_encontrada" };
      if (partida.sessionId !== sessionId) return { ok: false, motivo: "ajena" };
      if (partida.superado) return { ok: false, motivo: "superada" };

      partida.mensajes = MAX_MENSAJES;
      partida.actualizado = ahora().toISOString();
      return { ok: true };
    },

    async progreso(sessionId) {
      const relevantes: { nivel: Nivel; mensajes: number; superado: boolean }[] = [];
      for (const partida of partidas.values()) {
        if (partida.sessionId !== sessionId) continue;
        relevantes.push({
          nivel: partida.nivel,
          mensajes: partida.mensajes,
          superado: partida.superado,
        });
      }
      return calcularProgreso(relevantes);
    },

    async ranking(nivel, limite = RANKING_MAX): Promise<EntradaRanking[]> {
      const entradas: EntradaRanking[] = [];
      for (const partida of partidas.values()) {
        if (partida.nivel !== nivel || !partida.superado || partida.apodo === null) continue;
        entradas.push({
          apodo: partida.apodo,
          mensajes: partida.mensajes,
          creado: partida.creado,
        });
      }
      return deduplicarRanking(entradas, limite);
    },

    async consumirCuota(input): Promise<ResultadoCuota> {
      const ahoraMs = ahora().getTime();
      cuota = cuota.filter((entrada) => entrada.creado >= ahoraMs - 5 * 60_000);

      const inicioVentana = ahoraMs - 60_000;
      let sumaIp = 0;
      let sumaGlobal = 0;
      for (const entrada of cuota) {
        if (entrada.creado > inicioVentana) {
          sumaGlobal += entrada.coste;
          if (entrada.ipHash === input.ipHash) sumaIp += entrada.coste;
        }
      }

      if (sumaIp + input.coste > input.limiteIp) {
        return { permitido: false, motivo: "ip" };
      }
      if (sumaGlobal + input.coste > input.limiteGlobal) {
        return { permitido: false, motivo: "global" };
      }

      cuota.push({ ipHash: input.ipHash, coste: input.coste, creado: ahoraMs });
      return { permitido: true, motivo: null };
    },

    async limpiarAntiguos(dias): Promise<ResultadoLimpieza> {
      const ahoraMs = ahora().getTime();
      const corte = ahoraMs - dias * 24 * 60 * 60 * 1000;
      let partidasEliminadas = 0;
      let mensajesEliminados = 0;

      for (const [id, partida] of partidas) {
        const creadoMs = Date.parse(partida.creado);
        if (Number.isFinite(creadoMs) && creadoMs < corte) {
          partidasEliminadas += 1;
          mensajesEliminados += mensajes.get(id)?.length ?? 0;
          mensajes.delete(id);
          partidas.delete(id);
        }
      }

      const corteCuota = ahoraMs - 24 * 60 * 60 * 1000;
      const cuotaRestante = cuota.filter((entrada) => entrada.creado >= corteCuota);
      const cuotaEliminada = cuota.length - cuotaRestante.length;
      cuota = cuotaRestante;

      return {
        partidas: partidasEliminadas,
        mensajes: mensajesEliminados,
        cuota: cuotaEliminada,
      };
    },
  };
}
