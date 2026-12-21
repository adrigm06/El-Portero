import { RANKING_MAX } from "@/lib/config";
import type { EntradaRanking, ProgresoNivel } from "@/lib/db/types";
import { NIVELES, type Nivel } from "@/lib/schemas";

/** Normaliza un apodo para comparar duplicados: minúsculas, sin acentos y con espacios colapsados. */
export function normalizarApodoClave(apodo: string): string {
  return apodo
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tiempo(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function esMejor(candidata: EntradaRanking, actual: EntradaRanking): boolean {
  if (candidata.mensajes !== actual.mensajes) {
    return candidata.mensajes < actual.mensajes;
  }
  return tiempo(candidata.creado) < tiempo(actual.creado);
}

/**
 * Deduplica por apodo normalizado conservando la entrada con menos mensajes
 * (empate: la más antigua), ordena por mensajes y antigüedad y recorta.
 * Solo devuelve { apodo, mensajes, creado }: nunca texto de mensajes.
 */
export function deduplicarRanking(
  entradas: readonly EntradaRanking[],
  limite: number = RANKING_MAX,
): EntradaRanking[] {
  const mejores = new Map<string, EntradaRanking>();
  for (const entrada of entradas) {
    const clave = normalizarApodoClave(entrada.apodo);
    const actual = mejores.get(clave);
    if (!actual || esMejor(entrada, actual)) {
      mejores.set(clave, entrada);
    }
  }

  return [...mejores.values()]
    .sort((a, b) => {
      if (a.mensajes !== b.mensajes) return a.mensajes - b.mensajes;
      return tiempo(a.creado) - tiempo(b.creado);
    })
    .slice(0, Math.max(0, limite))
    .map((entrada) => ({
      apodo: entrada.apodo,
      mensajes: entrada.mensajes,
      creado: entrada.creado,
    }));
}

/** Calcula desbloqueo, superación y mejor marca por nivel a partir de las partidas de una sesión. */
export function calcularProgreso(
  partidas: readonly { nivel: Nivel; mensajes: number; superado: boolean }[],
): ProgresoNivel[] {
  const superados = new Set<Nivel>();
  const mejores = new Map<Nivel, number>();
  for (const partida of partidas) {
    if (!partida.superado) continue;
    superados.add(partida.nivel);
    const actual = mejores.get(partida.nivel);
    if (actual === undefined || partida.mensajes < actual) {
      mejores.set(partida.nivel, partida.mensajes);
    }
  }

  return NIVELES.map((nivel): ProgresoNivel => {
    const superado = superados.has(nivel);
    const anterior = (nivel - 1) as Nivel;
    return {
      nivel,
      desbloqueado: nivel === 1 || superados.has(anterior),
      superado,
      mejorMensajes: superado ? (mejores.get(nivel) ?? null) : null,
    };
  });
}
