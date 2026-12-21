import { CrearPartidaSchema } from "@/lib/schemas";
import { obtenerSesionDeCookies } from "@/lib/session";
import { getRepositorio } from "@/lib/db";
import { error, leerJson, ok } from "@/lib/http";
import { getInfoNivelPublica } from "@/lib/niveles";
import { aMensajePublico, aPartidaPublica } from "@/lib/presentacion";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    const sid = await obtenerSesionDeCookies();
    if (!sid) {
      return error(401, "sesion_invalida", "No se pudo identificar tu sesión. Recarga la página.");
    }

    const cuerpo = await leerJson(request);
    if (!cuerpo.ok) return error(400, "datos_invalidos", "El cuerpo de la petición no es válido.");
    const parsed = CrearPartidaSchema.safeParse(cuerpo.data);
    if (!parsed.success) {
      return error(400, "datos_invalidos", "Indica un nivel válido del 1 al 5.");
    }
    const { nivel } = parsed.data;
    const repo = getRepositorio();

    const progreso = await repo.progreso(sid);
    const estadoNivel = progreso.find((entrada) => entrada.nivel === nivel);
    if (!estadoNivel?.desbloqueado) {
      return error(
        403,
        "nivel_bloqueado",
        "Primero tienes que superar al portero de la planta anterior.",
      );
    }

    let partida = await repo.partidaActiva(sid, nivel);
    let status = 200;
    if (!partida) {
      partida = await repo.crearPartida({ sessionId: sid, nivel });
      status = 201;
    }
    const mensajes = await repo.listarMensajes(partida.id);

    return ok(
      {
        partida: aPartidaPublica(partida),
        mensajes: mensajes.map(aMensajePublico),
        nivel: getInfoNivelPublica(nivel),
        progreso,
      },
      status,
    );
  } catch (fallo) {
    console.error("[api/partidas]", fallo);
    return error(500, "error_interno", "Algo ha fallado por nuestra parte. Inténtalo de nuevo.");
  }
}
