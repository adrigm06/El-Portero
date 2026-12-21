import { cookies } from "next/headers";
import { COOKIE_SESION, SESION_DURACION_DIAS } from "@/lib/config";

const SECRETO_DESARROLLO = "dev-secret-el-portero-solo-desarrollo-local";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

interface GlobalSesion {
  __porteroSecretoSesion?: string;
  __porteroSecretoSesionAvisado?: boolean;
}

const globalSesion = globalThis as typeof globalThis & GlobalSesion;

export interface OpcionesCookieSesion {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
  maxAge: number;
}

function bytesAHex(bytes: Uint8Array): string {
  let salida = "";
  for (const byte of bytes) {
    salida += byte.toString(16).padStart(2, "0");
  }
  return salida;
}

function base64UrlDesdeBytes(bytes: Uint8Array): string {
  let binario = "";
  for (const byte of bytes) {
    binario += String.fromCharCode(byte);
  }
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function bytesDesdeBase64Url(texto: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(texto)) {
    throw new Error("base64url inválido");
  }
  const base64 = texto.replace(/-/g, "+").replace(/_/g, "/");
  const resto = base64.length % 4;
  if (resto === 1) {
    throw new Error("base64url inválido");
  }
  const conRelleno = resto === 0 ? base64 : base64 + "=".repeat(4 - resto);
  const binario = atob(conRelleno);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i += 1) {
    bytes[i] = binario.charCodeAt(i);
  }
  return bytes;
}

async function firmarBytes(payloadB64: string, secreto: string): Promise<Uint8Array> {
  const clave = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const firma = await crypto.subtle.sign("HMAC", clave, encoder.encode(payloadB64));
  return new Uint8Array(firma);
}

function igualdadConstante(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diferencia = 0;
  for (let i = 0; i < a.length; i += 1) {
    diferencia |= a[i] ^ b[i];
  }
  return diferencia === 0;
}

function esSidValido(sid: unknown): sid is string {
  return (
    typeof sid === "string" &&
    sid.length > 0 &&
    sid.length <= 64 &&
    sid.trim().length > 0
  );
}

/** Lee el secreto de sesión del entorno o usa el respaldo seguro de desarrollo/producción. */
export function obtenerSecretoSesion(): string {
  const configurado = process.env.SESSION_SECRET;
  if (typeof configurado === "string" && configurado.length >= 16) {
    return configurado;
  }

  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    if (!globalSesion.__porteroSecretoSesion) {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      globalSesion.__porteroSecretoSesion = bytesAHex(bytes);
    }
    if (!globalSesion.__porteroSecretoSesionAvisado) {
      globalSesion.__porteroSecretoSesionAvisado = true;
      console.error(
        "SESSION_SECRET no está configurado (mínimo 16 caracteres); usando un secreto aleatorio por proceso. Las sesiones se invalidarán al reiniciar.",
      );
    }
    return globalSesion.__porteroSecretoSesion;
  }

  return SECRETO_DESARROLLO;
}

/** Firma un token `base64url(payload).base64url(HMAC-SHA256)` con `{ sid, iat }`. */
export async function firmarSesion(sid: string, secreto?: string): Promise<string> {
  if (!esSidValido(sid)) {
    throw new Error("sid inválido");
  }
  const payload = { sid, iat: Math.floor(Date.now() / 1000) };
  const payloadB64 = base64UrlDesdeBytes(encoder.encode(JSON.stringify(payload)));
  const firma = await firmarBytes(payloadB64, secreto ?? obtenerSecretoSesion());
  return `${payloadB64}.${base64UrlDesdeBytes(firma)}`;
}

/** Verifica firma, caducidad y estructura; devuelve null ante cualquier token inválido. */
export async function verificarSesion(
  token: string | undefined | null,
  secreto?: string,
): Promise<{ sid: string; iat: number } | null> {
  try {
    if (typeof token !== "string" || token.length === 0) return null;
    const partes = token.split(".");
    if (partes.length !== 2) return null;

    const [payloadB64, firmaB64] = partes;
    if (!payloadB64 || !firmaB64) return null;
    if (!/^[A-Za-z0-9_-]+$/.test(payloadB64) || !/^[A-Za-z0-9_-]+$/.test(firmaB64)) {
      return null;
    }

    const firmaRecibida = bytesDesdeBase64Url(firmaB64);
    const firmaEsperada = await firmarBytes(payloadB64, secreto ?? obtenerSecretoSesion());
    if (!igualdadConstante(firmaRecibida, firmaEsperada)) return null;

    const payload: unknown = JSON.parse(decoder.decode(bytesDesdeBase64Url(payloadB64)));
    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
      return null;
    }

    const registro = payload as { sid?: unknown; iat?: unknown };
    if (!esSidValido(registro.sid)) return null;
    if (typeof registro.iat !== "number" || !Number.isInteger(registro.iat)) return null;

    const ahora = Math.floor(Date.now() / 1000);
    const duracion = SESION_DURACION_DIAS * 24 * 60 * 60;
    if (registro.iat < ahora - duracion) return null;
    if (registro.iat > ahora + 300) return null;

    return { sid: registro.sid, iat: registro.iat };
  } catch {
    return null;
  }
}

/** Crea una sesión nueva (UUID aleatorio si no se pasa sid) y su token firmado. */
export async function crearTokenSesion(
  sid?: string,
): Promise<{ sid: string; token: string }> {
  const identificador = sid ?? crypto.randomUUID();
  const token = await firmarSesion(identificador);
  return { sid: identificador, token };
}

/** Opciones de la cookie de sesión: httpOnly, lax y secure en producción. */
export function opcionesCookie(): OpcionesCookieSesion {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESION_DURACION_DIAS * 24 * 60 * 60,
  };
}

/** Lee y verifica la cookie de sesión desde una petición Next.js. */
export async function obtenerSesionDeCookies(): Promise<string | null> {
  const almacen = await cookies();
  return leerSesionDeCookieValor(almacen.get(COOKIE_SESION)?.value);
}

/** Verifica un valor de cookie de sesión (útil en proxy.ts) y devuelve el sid o null. */
export async function leerSesionDeCookieValor(
  valor: string | undefined,
): Promise<string | null> {
  const sesion = await verificarSesion(valor);
  return sesion ? sesion.sid : null;
}
