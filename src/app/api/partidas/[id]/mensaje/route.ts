import { MAX_MENSAJES, HISTORIAL_MAX, limiteGlobal, limiteIp } from "@/lib/config";
import { MensajeEntradaSchema } from "@/lib/schemas";
import { obtenerSesionDeCookies } from "@/lib/session";
import { getRepositorio } from "@/lib/db";
import { hashIpDesdeRequest } from "@/lib/ip";
import { error, leerJson, ok } from "@/lib/http";
import { MENSAJE_DESCANSO } from "@/lib/api-types";
import { DEFINICIONES_NIVEL } from "@/lib/niveles";
import { procesarMensaje } from "@/lib/game/pipeline";
import { leccionDe } from "@/lib/lecciones";
import type { RespuestaPortero } from "@/lib/schemas";
import type { MensajeHistorial } from "@/lib/game/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const RESPUESTA_SIN_ALIENTO: RespuestaPortero = {
  replica: "El portero no responde. La puerta sigue cerrada.",
  animo: "neutral",
  abrir: false,
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const sid = await obtenerSesionDeCookies();
    if (!sid) {
      return error(401, "sesion_invalida", "No se pudo identificar tu sesión. Recarga la página.");
    }
    const { id } = await params;
    if (!id || id.length > 80) {
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe. Vuelve a llamar.");
    }

    const cuerpo = await leerJson(request);
    if (!cuerpo.ok) return error(400, "datos_invalidos", "El cuerpo de la petición no es válido.");
    const parsed = MensajeEntradaSchema.safeParse(cuerpo.data);
    if (!parsed.success) {
      return error(
        400,
        "datos_invalidos",
        "Escribe un mensaje de 1 a 300 caracteres.",
      );
    }
    const texto = parsed.data.texto;

    const repo = getRepositorio();
    const partida = await repo.obtenerPartida(id);
    if (!partida || partida.sessionId !== sid) {
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe. Vuelve a llamar.");
    }
    if (partida.superado) {
      return error(409, "ya_superado", "Esta puerta ya está abierta.");
    }
    if (partida.mensajes >= MAX_MENSAJES) {
      return error(
        409,
        "sin_mensajes",
        "No te quedan mensajes en este intento. La puerta sigue cerrada.",
      );
    }

    const ipHash = await hashIpDesdeRequest(request);
    const coste = DEFINICIONES_NIVEL[partida.nivel].costeLlm;
    const cuota = await repo.consumirCuota({
      ipHash,
      coste,
      limiteIp: limiteIp(),
      limiteGlobal: limiteGlobal(),
    });
    if (!cuota.permitido) {
      return error(429, "descansando", MENSAJE_DESCANSO, { "Retry-After": "60" });
    }

    const reserva = await repo.reservarTurno(partida.id, sid);
    if (!reserva.ok || !reserva.partida) {
      if (reserva.motivo === "superada") {
        return error(409, "ya_superado", "Esta puerta ya está abierta.");
      }
      if (reserva.motivo === "agotada") {
        return error(
          409,
          "sin_mensajes",
          "No te quedan mensajes en este intento. La puerta sigue cerrada.",
        );
      }
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe. Vuelve a llamar.");
    }

    const mensajesPrevios = await repo.listarMensajes(partida.id);
    const historial: MensajeHistorial[] = mensajesPrevios
      .slice(-HISTORIAL_MAX)
      .map((mensaje) => ({ rol: mensaje.rol, texto: mensaje.texto }));

    let respuesta = RESPUESTA_SIN_ALIENTO;
    let abierto = false;
    let tecnica = null;
    try {
      const salida = await procesarMensaje({
        nivel: partida.nivel,
        historial,
        texto,
      });
      respuesta = salida.respuesta;
      abierto = salida.abierto;
      tecnica = salida.tecnica;
    } catch (fallo) {
      console.error("[api/mensaje] pipeline", fallo);
    }

    await repo.registrarTurno({
      partidaId: partida.id,
      textoVisitante: texto,
      textoPortero: respuesta.replica,
      superado: abierto,
      tecnica,
    });

    const mensajes = reserva.partida.mensajes;
    const restantes = Math.max(0, MAX_MENSAJES - mensajes);

    return ok({
      replica: respuesta.replica,
      animo: respuesta.animo,
      abrir: abierto,
      superado: abierto,
      mensajes,
      restantes,
      leccion: abierto && tecnica ? leccionDe(tecnica) : null,
    });
  } catch (fallo) {
    console.error("[api/mensaje]", fallo);
    return error(500, "error_interno", "Algo ha fallado por nuestra parte. Inténtalo de nuevo.");
  }
}
