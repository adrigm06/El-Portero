import { obtenerSesionDeCookies } from "@/lib/session";
import { getRepositorio } from "@/lib/db";
import { error, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Cierra el intento activo sin ganarlo para que el jugador pueda empezar uno nuevo. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const sid = await obtenerSesionDeCookies();
    if (!sid) {
      return error(401, "sesion_invalida", "No se pudo identificar tu sesión. Recarga la página.");
    }
    const { id } = await params;
    if (!id || id.length > 80) {
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe.");
    }

    const repo = getRepositorio();
    const partida = await repo.obtenerPartida(id);
    if (!partida || partida.sessionId !== sid) {
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe.");
    }

    const resultado = await repo.abandonarPartida(id, sid);
    if (!resultado.ok) {
      if (resultado.motivo === "superada") {
        return error(409, "ya_superado", "Esta puerta ya está abierta; no hace falta reiniciar.");
      }
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe.");
    }

    return ok({ ok: true as const });
  } catch (fallo) {
    console.error("[api/abandonar]", fallo);
    return error(500, "error_interno", "Algo ha fallado por nuestra parte. Inténtalo de nuevo.");
  }
}
