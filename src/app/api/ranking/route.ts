import { RANKING_MAX } from "@/lib/config";
import { RankingQuerySchema } from "@/lib/schemas";
import { getRepositorio } from "@/lib/db";
import { error, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const parsed = RankingQuerySchema.safeParse({
      nivel: url.searchParams.get("nivel") ?? "1",
    });
    if (!parsed.success) {
      return error(400, "datos_invalidos", "Indica un nivel válido del 1 al 5.");
    }
    const entradas = await getRepositorio().ranking(parsed.data.nivel, RANKING_MAX);
    return ok({ nivel: parsed.data.nivel, entradas });
  } catch (fallo) {
    console.error("[api/ranking]", fallo);
    return error(500, "error_interno", "Algo ha fallado por nuestra parte. Inténtalo de nuevo.");
  }
}
