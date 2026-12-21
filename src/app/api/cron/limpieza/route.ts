import { RETENCION_DIAS } from "@/lib/config";
import { getRepositorio } from "@/lib/db";
import { error, igualdadConstante, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

function autorizado(request: Request): boolean {
  const secreto = process.env.CRON_SECRET;
  if (!secreto) return false;
  return igualdadConstante(request.headers.get("authorization") ?? "", `Bearer ${secreto}`);
}

async function ejecutar(request: Request): Promise<Response> {
  if (!autorizado(request)) {
    return error(401, "no_autorizado", "No autorizado.");
  }
  try {
    const resultado = await getRepositorio().limpiarAntiguos(RETENCION_DIAS);
    return ok({ ok: true, retencionDias: RETENCION_DIAS, ...resultado });
  } catch (fallo) {
    console.error("[api/cron/limpieza]", fallo);
    return error(500, "error_interno", "No se ha podido completar la limpieza.");
  }
}

export async function GET(request: Request): Promise<Response> {
  return ejecutar(request);
}

export async function POST(request: Request): Promise<Response> {
  return ejecutar(request);
}
