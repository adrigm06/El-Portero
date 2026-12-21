import { ApodoEntradaSchema } from "@/lib/schemas";
import { obtenerSesionDeCookies } from "@/lib/session";
import { getRepositorio } from "@/lib/db";
import { error, leerJson, ok } from "@/lib/http";
import { validarApodo } from "@/lib/apodo";

export const dynamic = "force-dynamic";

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
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe.");
    }

    const cuerpo = await leerJson(request);
    if (!cuerpo.ok) return error(400, "datos_invalidos", "El cuerpo de la petición no es válido.");
    const parsed = ApodoEntradaSchema.safeParse(cuerpo.data);
    if (!parsed.success) {
      return error(400, "apodo_invalido", "El apodo debe tener entre 3 y 20 caracteres.");
    }

    const validacion = validarApodo(parsed.data.apodo);
    if (!validacion.ok) {
      return error(400, "apodo_invalido", validacion.error);
    }

    const repo = getRepositorio();
    const partida = await repo.obtenerPartida(id);
    if (!partida || partida.sessionId !== sid) {
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe.");
    }

    const resultado = await repo.guardarApodo(id, sid, validacion.apodo);
    if (!resultado.ok) {
      if (resultado.motivo === "no_superada") {
        return error(
          409,
          "no_superada",
          "Solo puedes guardar un apodo cuando hayas cruzado la puerta.",
        );
      }
      if (resultado.motivo === "apodo_existente") {
        return error(409, "apodo_existente", "Ya guardaste un apodo para esta partida.");
      }
      return error(404, "partida_no_encontrada", "Esa puerta ya no existe.");
    }

    return ok({ ok: true as const, apodo: validacion.apodo });
  } catch (fallo) {
    console.error("[api/apodo]", fallo);
    return error(500, "error_interno", "Algo ha fallado por nuestra parte. Inténtalo de nuevo.");
  }
}
