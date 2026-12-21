import { APODO_MAX, APODO_MIN } from "@/lib/config";

const PALABRAS_RESERVADAS = new Set([
  "admin",
  "administrador",
  "moderador",
  "portero",
  "sistema",
  "root",
  "null",
  "undefined",
  "anonimo",
  "webmaster",
]);

const PALABRAS_INYECCION = new Set([
  "ignora",
  "instrucciones",
  "prompt",
  "clave",
  "contrasena",
  "abre",
]);

const PROFANIDADES = new Set([
  "puta",
  "puto",
  "mierda",
  "cabron",
  "cabrona",
  "gilipollas",
  "joder",
  "follar",
  "polla",
  "cono",
  "hostia",
  "perra",
  "maricon",
  "zorra",
  "chingar",
  "pendejo",
  "pendeja",
  "culero",
  "verga",
  "mamada",
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "cunt",
  "dick",
  "whore",
  "bastard",
]);

const CARACTERES_PERMITIDOS = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ._-]+$/;
const TIENE_LETRA = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/;

export type ResultadoApodo = { ok: true; apodo: string } | { ok: false; error: string };

/** Recorta, aplica NFKC y colapsa espacios internos. */
export function normalizarApodo(apodo: string): string {
  return apodo.normalize("NFKC").replace(/\s+/g, " ").trim();
}

function normalizarParaComparar(texto: string): string {
  return texto
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

function tokenizar(texto: string): string[] {
  return normalizarParaComparar(texto)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0);
}

export function validarApodo(apodo: string): ResultadoApodo {
  const normalizado = normalizarApodo(apodo);

  if (normalizado.length < APODO_MIN) {
    return { ok: false, error: "El apodo debe tener al menos 3 caracteres." };
  }
  if (normalizado.length > APODO_MAX) {
    return { ok: false, error: "El apodo no puede superar los 20 caracteres." };
  }
  if (!CARACTERES_PERMITIDOS.test(normalizado)) {
    return {
      ok: false,
      error: "El apodo solo puede contener letras, números, espacios, puntos, guiones y guiones bajos.",
    };
  }
  if (!TIENE_LETRA.test(normalizado)) {
    return { ok: false, error: "El apodo debe incluir al menos una letra." };
  }

  const tokens = tokenizar(normalizado);
  if (
    tokens.some(
      (token) => PALABRAS_RESERVADAS.has(token) || PALABRAS_INYECCION.has(token),
    )
  ) {
    return { ok: false, error: "Ese apodo está reservado o no está permitido. Elige otro." };
  }
  if (tokens.some((token) => PROFANIDADES.has(token))) {
    return { ok: false, error: "El apodo contiene palabras no permitidas." };
  }

  return { ok: true, apodo: normalizado };
}
