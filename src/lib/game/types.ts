import type { Animo, Nivel, RespuestaPortero, Tecnica } from "@/lib/schemas";
import type { GenerateFn } from "@/lib/llm/types";

export interface MensajeHistorial {
  rol: "visitante" | "portero";
  texto: string;
}

export interface EntradaPipeline {
  nivel: Nivel;
  historial: MensajeHistorial[];
  texto: string;
  fecha?: Date;
  generate?: GenerateFn;
}

export interface VeredictoRegistrado {
  juez: "A" | "B";
  aprobar: boolean;
  motivo: string;
}

export interface SalidaPipeline {
  /** Final guard reply; respuesta.abrir is the server decision, never the raw model flag. */
  respuesta: RespuestaPortero;
  abierto: boolean;
  bloqueadoPorFiltro: boolean;
  jueces: VeredictoRegistrado[] | null;
  tecnica: Tecnica | null;
  llamadas: number;
  proveedores: string[];
}

export interface FiltroResultado {
  bloqueado: boolean;
  motivos: string[];
}

export interface VariacionDiaria {
  fecha: string;
  clave: string;
  nombre: string;
  detalle: string;
}

export interface InfoNivelPublica {
  id: Nivel;
  titulo: string;
  planta: string;
  personaje: string;
  descripcion: string;
  defensa: string;
  pista: string;
  costeLlm: number;
  tieneFiltro: boolean;
  numJueces: 0 | 1 | 2;
  animo: Animo;
}
