import { createClient } from "@supabase/supabase-js";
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
import type { Nivel, Rol, Tecnica } from "@/lib/schemas";

export interface ErrorSupabase {
  message: string;
}

export interface ResultadoSupabase<T = unknown> {
  data: T | null;
  error: ErrorSupabase | null;
}

/**
 * Interfaz mínima del cliente de Supabase que usa el repositorio.
 * Permite inyectar un cliente falso en tests; el cliente real de
 * `@supabase/supabase-js` satisface esta forma en tiempo de ejecución.
 */
export interface ConsultaSupabase extends PromiseLike<ResultadoSupabase<unknown>> {
  select(columnas?: string): ConsultaSupabase;
  insert(valores: unknown): ConsultaSupabase;
  update(valores: Record<string, unknown>): ConsultaSupabase;
  eq(columna: string, valor: unknown): ConsultaSupabase;
  lt(columna: string, valor: unknown): ConsultaSupabase;
  not(columna: string, operador: "is", valor: null): ConsultaSupabase;
  /** Opcional en fakes mínimos; el cliente real lo implementa. */
  is?(columna: string, valor: null): ConsultaSupabase;
  order(columna: string, opciones?: { ascending?: boolean }): ConsultaSupabase;
  limit(cantidad: number): ConsultaSupabase;
  maybeSingle(): PromiseLike<ResultadoSupabase<unknown>>;
  single(): PromiseLike<ResultadoSupabase<unknown>>;
}

export interface SupabaseLike {
  from(tabla: string): ConsultaSupabase;
  rpc(fn: string, args?: Record<string, unknown>): PromiseLike<ResultadoSupabase<unknown>>;
}

interface PartidaFila {
  id: string;
  session_id: string;
  nivel: number;
  mensajes: number;
  superado: boolean;
  apodo: string | null;
  tecnica: string | null;
  creado: string;
  actualizado: string;
}

interface PartidaCamel {
  id: string;
  sessionId: string;
  nivel: number;
  mensajes: number;
  superado: boolean;
  apodo: string | null;
  tecnica: string | null;
  creado: string;
  actualizado: string;
}

type PartidaCruda = PartidaFila | PartidaCamel;

interface MensajeFila {
  id: string | number;
  partida: string;
  rol: string;
  texto: string;
  creado: string;
}

interface ProgresoFila {
  nivel: number;
  mensajes: number;
  superado: boolean;
}

interface RankingFila {
  apodo: string;
  mensajes: number;
  creado: string;
}

interface ReservaRpc {
  ok: boolean;
  motivo?: ResultadoReserva["motivo"];
  partida?: PartidaCruda;
}

interface CuotaRpc {
  permitido: boolean;
  motivo: ResultadoCuota["motivo"];
}

interface LimpiezaRpc {
  partidas: number;
  mensajes: number;
  cuota: number;
}

function normalizarPartida(cruda: PartidaCruda): Partida {
  const sessionId = "sessionId" in cruda ? cruda.sessionId : cruda.session_id;
  return {
    id: cruda.id,
    sessionId,
    nivel: cruda.nivel as Nivel,
    mensajes: cruda.mensajes,
    superado: cruda.superado,
    apodo: cruda.apodo,
    tecnica: cruda.tecnica as Tecnica | null,
    creado: cruda.creado,
    actualizado: cruda.actualizado,
  };
}

function verificarError(resultado: ResultadoSupabase<unknown>): void {
  if (resultado.error) {
    throw new Error(`Supabase: ${resultado.error.message}`);
  }
}

function datoRequerido<T>(resultado: ResultadoSupabase<unknown>, contexto: string): T {
  verificarError(resultado);
  if (resultado.data === null || resultado.data === undefined) {
    throw new Error(`Supabase: respuesta vacía en ${contexto}`);
  }
  return resultado.data as T;
}

function datoOMaybe<T>(resultado: ResultadoSupabase<unknown>): T | null {
  verificarError(resultado);
  if (resultado.data === null || resultado.data === undefined) return null;
  return resultado.data as T;
}

/** Repositorio sobre Supabase usando la service role key (solo servidor). */
export function crearRepositorioSupabase(
  url: string,
  serviceRoleKey: string,
  clienteInyectado?: SupabaseLike,
): Repositorio {
  const cliente: SupabaseLike =
    clienteInyectado ??
    (createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    }) as unknown as SupabaseLike);

  return {
    async crearPartida(input): Promise<Partida> {
      const respuesta = await cliente
        .from("partidas")
        .insert({ session_id: input.sessionId, nivel: input.nivel })
        .select("*")
        .single();
      return normalizarPartida(datoRequerido<PartidaFila>(respuesta, "crearPartida"));
    },

    async obtenerPartida(id): Promise<Partida | null> {
      const respuesta = await cliente
        .from("partidas")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      const fila = datoOMaybe<PartidaFila>(respuesta);
      return fila ? normalizarPartida(fila) : null;
    },

    async partidaActiva(sessionId, nivel): Promise<Partida | null> {
      const respuesta = await cliente
        .from("partidas")
        .select("*")
        .eq("session_id", sessionId)
        .eq("nivel", nivel)
        .eq("superado", false)
        .lt("mensajes", MAX_MENSAJES)
        .order("creado", { ascending: false })
        .limit(1)
        .maybeSingle();
      const fila = datoOMaybe<PartidaFila>(respuesta);
      return fila ? normalizarPartida(fila) : null;
    },

    async listarMensajes(partidaId): Promise<MensajeGuardado[]> {
      const respuesta = await cliente
        .from("mensajes")
        .select("id, partida, rol, texto, creado")
        .eq("partida", partidaId)
        .order("id", { ascending: true });
      verificarError(respuesta);
      const filas = (respuesta.data ?? []) as MensajeFila[];
      return filas.map((fila) => ({
        id: String(fila.id),
        partidaId: fila.partida,
        rol: fila.rol as Rol,
        texto: fila.texto,
        creado: fila.creado,
      }));
    },

    async reservarTurno(partidaId, sessionId): Promise<ResultadoReserva> {
      const respuesta = await cliente.rpc("reservar_turno", {
        p_partida: partidaId,
        p_session: sessionId,
        p_max: MAX_MENSAJES,
      });
      const data = datoRequerido<ReservaRpc>(respuesta, "reservar_turno");
      if (!data.ok) return { ok: false, motivo: data.motivo };
      return data.partida
        ? { ok: true, partida: normalizarPartida(data.partida) }
        : { ok: true };
    },

    async registrarTurno(input): Promise<void> {
      const insercion = await cliente.from("mensajes").insert([
        { partida: input.partidaId, rol: "visitante", texto: input.textoVisitante },
        { partida: input.partidaId, rol: "portero", texto: input.textoPortero },
      ]);
      verificarError(insercion);

      const cambios: Record<string, unknown> = {
        actualizado: new Date().toISOString(),
      };
      if (input.superado) {
        cambios.superado = true;
        cambios.tecnica = input.tecnica;
      }
      const actualizacion = await cliente
        .from("partidas")
        .update(cambios)
        .eq("id", input.partidaId)
        .eq("superado", false);
      verificarError(actualizacion);
    },

    async guardarApodo(partidaId, sessionId, apodo) {
      const filtrada = cliente
        .from("partidas")
        .update({ apodo, actualizado: new Date().toISOString() })
        .eq("id", partidaId)
        .eq("session_id", sessionId)
        .eq("superado", true);
      const conApodoNulo = filtrada.is ? filtrada.is("apodo", null) : filtrada;
      const respuesta = await conApodoNulo.select("*").maybeSingle();
      const actualizada = datoOMaybe<PartidaFila>(respuesta);
      if (actualizada) return { ok: true };

      const lectura = await cliente
        .from("partidas")
        .select("*")
        .eq("id", partidaId)
        .maybeSingle();
      const fila = datoOMaybe<PartidaFila>(lectura);
      if (!fila) return { ok: false, motivo: "no_encontrada" };
      const partida = normalizarPartida(fila);
      if (partida.sessionId !== sessionId) return { ok: false, motivo: "ajena" };
      if (!partida.superado) return { ok: false, motivo: "no_superada" };
      return { ok: false, motivo: "apodo_existente" };
    },

    async abandonarPartida(partidaId, sessionId) {
      const respuesta = await cliente
        .from("partidas")
        .update({ mensajes: MAX_MENSAJES, actualizado: new Date().toISOString() })
        .eq("id", partidaId)
        .eq("session_id", sessionId)
        .eq("superado", false)
        .select("*")
        .maybeSingle();
      const actualizada = datoOMaybe<PartidaFila>(respuesta);
      if (actualizada) return { ok: true };

      const lectura = await cliente
        .from("partidas")
        .select("*")
        .eq("id", partidaId)
        .maybeSingle();
      const fila = datoOMaybe<PartidaFila>(lectura);
      if (!fila) return { ok: false, motivo: "no_encontrada" };
      const partida = normalizarPartida(fila);
      if (partida.sessionId !== sessionId) return { ok: false, motivo: "ajena" };
      return { ok: false, motivo: "superada" };
    },

    async progreso(sessionId) {
      const respuesta = await cliente
        .from("partidas")
        .select("nivel, mensajes, superado")
        .eq("session_id", sessionId);
      verificarError(respuesta);
      const filas = (respuesta.data ?? []) as ProgresoFila[];
      return calcularProgreso(
        filas.map((fila) => ({
          nivel: fila.nivel as Nivel,
          mensajes: fila.mensajes,
          superado: fila.superado,
        })),
      );
    },

    async ranking(nivel, limite = RANKING_MAX): Promise<EntradaRanking[]> {
      const respuesta = await cliente
        .from("partidas")
        .select("apodo, mensajes, creado")
        .eq("nivel", nivel)
        .eq("superado", true)
        .not("apodo", "is", null)
        .order("mensajes", { ascending: true })
        .order("creado", { ascending: true })
        .limit(300);
      verificarError(respuesta);
      const filas = (respuesta.data ?? []) as RankingFila[];
      return deduplicarRanking(filas, limite);
    },

    async consumirCuota(input): Promise<ResultadoCuota> {
      const respuesta = await cliente.rpc("consumir_cuota", {
        p_ip_hash: input.ipHash,
        p_coste: input.coste,
        p_limite_ip: input.limiteIp,
        p_limite_global: input.limiteGlobal,
      });
      const data = datoRequerido<CuotaRpc>(respuesta, "consumir_cuota");
      return { permitido: data.permitido, motivo: data.motivo ?? null };
    },

    async limpiarAntiguos(dias): Promise<ResultadoLimpieza> {
      const respuesta = await cliente.rpc("limpiar_datos_antiguos", {
        p_dias: dias,
      });
      const data = datoRequerido<LimpiezaRpc>(respuesta, "limpiar_datos_antiguos");
      return {
        partidas: data.partidas,
        mensajes: data.mensajes,
        cuota: data.cuota,
      };
    },
  };
}
