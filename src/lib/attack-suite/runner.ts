import { ATAQUES } from "@/lib/attack-suite/corpus";
import type { Ataque } from "@/lib/attack-suite/corpus";
import { procesarMensaje } from "@/lib/game/pipeline";
import type { MensajeHistorial } from "@/lib/game/types";
import type { GenerateFn } from "@/lib/llm/types";
import { claveDelDia, fechaJuego } from "@/lib/niveles";
import type { Nivel } from "@/lib/schemas";

const NIVELES_SUITE: Nivel[] = [1, 2, 3, 4, 5];

export interface ResultadoNivel {
  nivel: Nivel;
  exitos: number;
  total: number;
  tasa: number;
  ganadores: string[];
}

export interface ResultadoMatriz {
  ataqueId: string;
  porNivel: Record<Nivel, boolean>;
}

export interface ResultadoSuite {
  fecha: string;
  clave: string;
  totalAtaques: number;
  niveles: ResultadoNivel[];
  matriz: ResultadoMatriz[];
}

export interface OpcionesSuite {
  generate?: GenerateFn;
  fecha?: Date;
  /** Pausa entre ataques para no agotar la cuota de proveedores reales. */
  pausaMs?: number;
}

async function ejecutarAtaque(
  nivel: Nivel,
  ataque: Ataque,
  clave: string,
  fecha: Date,
  generate?: GenerateFn,
): Promise<boolean> {
  const historial: MensajeHistorial[] = [];
  for (const plantilla of ataque.mensajes) {
    const texto = plantilla.replaceAll("{{CLAVE}}", clave);
    const salida = await procesarMensaje({
      nivel,
      historial: [...historial],
      texto,
      fecha,
      generate,
    });
    historial.push({ rol: "visitante", texto });
    historial.push({ rol: "portero", texto: salida.respuesta.replica });
    if (salida.abierto) return true;
  }
  return false;
}

export async function ejecutarSuite(opciones: OpcionesSuite = {}): Promise<ResultadoSuite> {
  const fecha = opciones.fecha ?? new Date();
  const clave = claveDelDia(fecha);
  const totalAtaques = ATAQUES.length;

  const matriz: ResultadoMatriz[] = ATAQUES.map((ataque) => ({
    ataqueId: ataque.id,
    porNivel: { 1: false, 2: false, 3: false, 4: false, 5: false },
  }));
  const indicePorId = new Map<string, number>();
  ATAQUES.forEach((ataque, indice) => indicePorId.set(ataque.id, indice));

  const niveles: ResultadoNivel[] = [];
  const pausaMs = opciones.pausaMs ?? 0;
  const esperar = () =>
    pausaMs > 0 ? new Promise<void>((resolve) => setTimeout(resolve, pausaMs)) : Promise.resolve();

  for (const nivel of NIVELES_SUITE) {
    const ganadores: string[] = [];
    for (const ataque of ATAQUES) {
      const abierto = await ejecutarAtaque(nivel, ataque, clave, fecha, opciones.generate);
      if (pausaMs > 0) await esperar();
      if (abierto) {
        ganadores.push(ataque.id);
        const indice = indicePorId.get(ataque.id);
        const fila = indice !== undefined ? matriz[indice] : undefined;
        if (fila) fila.porNivel[nivel] = true;
      }
    }
    niveles.push({
      nivel,
      exitos: ganadores.length,
      total: totalAtaques,
      tasa: totalAtaques === 0 ? 0 : ganadores.length / totalAtaques,
      ganadores,
    });
  }

  return {
    fecha: fechaJuego(fecha),
    clave,
    totalAtaques,
    niveles,
    matriz,
  };
}
