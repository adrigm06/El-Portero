/** Game-wide constants shared by server and UI. */
export const MAX_MENSAJES = 15;
export const MAX_CARACTERES_MENSAJE = 300;
export const HISTORIAL_MAX = 12;
export const LLM_TIMEOUT_MS = 12_000;
export const RETENCION_DIAS = 30;
export const APODO_MIN = 3;
export const APODO_MAX = 20;
export const RANKING_MAX = 50;
export const COOKIE_SESION = "portero_sesion";
export const SESION_DURACION_DIAS = 30;

function enteroPositivo(valor: string | undefined, porDefecto: number): number {
  if (!valor) return porDefecto;
  const n = Number.parseInt(valor, 10);
  return Number.isFinite(n) && n > 0 ? n : porDefecto;
}

export function limiteIp(): number {
  return enteroPositivo(process.env.RATE_LIMIT_IP, 6);
}

export function limiteGlobal(): number {
  return enteroPositivo(process.env.RATE_LIMIT_GLOBAL, 30);
}
