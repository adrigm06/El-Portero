import { obtenerSesionDeCookies } from "@/lib/session";
import { getRepositorio } from "@/lib/db";
import { error, ok } from "@/lib/http";
import { getTodosLosNivelesPublicos } from "@/lib/niveles";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const sid = await obtenerSesionDeCookies();
    if (!sid) {
      return error(401, "sesion_invalida", "No se pudo identificar tu sesión. Recarga la página.");
    }
    const progreso = await getRepositorio().progreso(sid);
    return ok({ progreso, niveles: getTodosLosNivelesPublicos() });
  } catch (fallo) {
    console.error("[api/progreso]", fallo);
    return error(500, "error_interno", "Algo ha fallado por nuestra parte. Inténtalo de nuevo.");
  }
}
