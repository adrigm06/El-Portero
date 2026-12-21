import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  COOKIE_SESION,
  SESION_DURACION_DIAS,
} from "@/lib/config";
import {
  crearTokenSesion,
  firmarSesion,
  leerSesionDeCookieValor,
  obtenerSecretoSesion,
  opcionesCookie,
  verificarSesion,
} from "@/lib/session";

const SECRETO = "secreto-de-prueba-suficientemente-largo";

function base64Url(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let binario = "";
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function firmarManualmente(payload: unknown, secreto: string): Promise<string> {
  const payloadB64 = base64Url(JSON.stringify(payload));
  const clave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const firma = new Uint8Array(
    await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(payloadB64)),
  );
  let binario = "";
  for (const byte of firma) binario += String.fromCharCode(byte);
  const firmaB64 = btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return `${payloadB64}.${firmaB64}`;
}

describe("sesión firmada", () => {
  const ahoraMs = new Date("2026-12-21T12:00:00.000Z").getTime();
  const ahoraS = Math.floor(ahoraMs / 1000);

  beforeEach(() => {
    vi.spyOn(Date, "now").mockReturnValue(ahoraMs);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("firma y verifica un sid conservando iat en segundos", async () => {
    const token = await firmarSesion("sesion-123", SECRETO);
    const partes = token.split(".");
    expect(partes).toHaveLength(2);
    expect(partes[0]).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(partes[1]).toMatch(/^[A-Za-z0-9_-]+$/);

    const payload = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(partes[0].replace(/-/g, "+").replace(/_/g, "/")), (c) =>
          c.charCodeAt(0),
        ),
      ),
    ) as { sid: string; iat: number };
    expect(payload).toEqual({ sid: "sesion-123", iat: ahoraS });

    expect(await verificarSesion(token, SECRETO)).toEqual({ sid: "sesion-123", iat: ahoraS });
  });

  it("crearTokenSesion genera un UUID y devuelve token verificable", async () => {
    vi.stubEnv("SESSION_SECRET", SECRETO);
    const { sid, token } = await crearTokenSesion();
    expect(sid).toMatch(/^[0-9a-f-]{36}$/i);
    expect(await verificarSesion(token, SECRETO)).toEqual({ sid, iat: ahoraS });

    const conSid = await crearTokenSesion("sid-fijo");
    expect(conSid.sid).toBe("sid-fijo");
    expect((await verificarSesion(conSid.token, SECRETO))?.sid).toBe("sid-fijo");
  });

  it("rechaza payload o firma manipulados", async () => {
    const token = await firmarSesion("sesion-123", SECRETO);
    const [payloadB64, firmaB64] = token.split(".");

    const otroPayload = base64Url(JSON.stringify({ sid: "sesion-999", iat: ahoraS }));
    expect(await verificarSesion(`${otroPayload}.${firmaB64}`, SECRETO)).toBeNull();

    const ultimo = firmaB64.at(-1) === "A" ? "B" : "A";
    const firmaMala = `${firmaB64.slice(0, -1)}${ultimo}`;
    expect(await verificarSesion(`${payloadB64}.${firmaMala}`, SECRETO)).toBeNull();
  });

  it("rechaza secretos distintos", async () => {
    const token = await firmarSesion("sesion-123", "otro-secreto-distinto-123456");
    expect(await verificarSesion(token, SECRETO)).toBeNull();
  });

  it("rechaza sesiones caducadas y acepta justo antes del límite", async () => {
    const token = await firmarSesion("sesion-123", SECRETO);
    const duracionMs = SESION_DURACION_DIAS * 24 * 60 * 60 * 1000;

    vi.spyOn(Date, "now").mockReturnValue(ahoraMs + duracionMs);
    expect(await verificarSesion(token, SECRETO)).toEqual({ sid: "sesion-123", iat: ahoraS });

    vi.spyOn(Date, "now").mockReturnValue(ahoraMs + duracionMs + 1000);
    expect(await verificarSesion(token, SECRETO)).toBeNull();
  });

  it("rechaza iat futuro más allá de 300 segundos y acepta hasta 300", async () => {
    const dentro = await firmarManualmente({ sid: "s", iat: ahoraS + 300 }, SECRETO);
    expect(await verificarSesion(dentro, SECRETO)).toEqual({ sid: "s", iat: ahoraS + 300 });

    const fuera = await firmarManualmente({ sid: "s", iat: ahoraS + 301 }, SECRETO);
    expect(await verificarSesion(fuera, SECRETO)).toBeNull();
  });

  it("rechaza tokens malformados, payloads inválidos e iat no entero sin lanzar", async () => {
    const malformados: Array<string | null | undefined> = [
      undefined,
      null,
      "",
      "sin-punto",
      "a.b.c",
      "@@@.@@@",
      "e30.", // firma vacía
      ".e30",
      await firmarManualmente({ sid: "s", iat: ahoraS + 0.5 }, SECRETO),
      await firmarManualmente({ sid: "", iat: ahoraS }, SECRETO),
      await firmarManualmente({ sid: "x".repeat(65), iat: ahoraS }, SECRETO),
      await firmarManualmente({ sid: "s" }, SECRETO),
      `${base64Url("no-es-json")}.firma`,
    ];
    for (const token of malformados) {
      await expect(verificarSesion(token, SECRETO)).resolves.toBeNull();
    }

    const sinFirmaValida = await firmarManualmente({ sid: "s", iat: "123" }, SECRETO);
    expect(await verificarSesion(sinFirmaValida, SECRETO)).toBeNull();
  });

  it("valida el sid al firmar", async () => {
    await expect(firmarSesion("", SECRETO)).rejects.toThrow();
    await expect(firmarSesion("   ", SECRETO)).rejects.toThrow();
    await expect(firmarSesion("x".repeat(65), SECRETO)).rejects.toThrow();
    await expect(firmarSesion("x".repeat(64), SECRETO)).resolves.toBeTypeOf("string");
  });

  it("devuelve opciones de cookie seguras según entorno", () => {
    vi.stubEnv("NODE_ENV", "test");
    expect(opcionesCookie()).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: SESION_DURACION_DIAS * 24 * 60 * 60,
    });

    vi.stubEnv("NODE_ENV", "production");
    expect(opcionesCookie()).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: SESION_DURACION_DIAS * 24 * 60 * 60,
    });
  });

  it("lee el sid de una cookie válida y devuelve null si no lo es", async () => {
    vi.stubEnv("SESSION_SECRET", SECRETO);
    const token = await firmarSesion("sid-cookie");
    expect(await leerSesionDeCookieValor(token)).toBe("sid-cookie");
    expect(await leerSesionDeCookieValor(undefined)).toBeNull();
    expect(await leerSesionDeCookieValor("basura")).toBeNull();
    expect(COOKIE_SESION).toBe("portero_sesion");
  });

  it("obtenerSecretoSesion usa SESSION_SECRET largo y un valor fijo en desarrollo", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("SESSION_SECRET", "secreto-de-entorno-largo-1234");
    expect(obtenerSecretoSesion()).toBe("secreto-de-entorno-largo-1234");

    vi.stubEnv("SESSION_SECRET", "corto");
    expect(obtenerSecretoSesion()).toBe("dev-secret-el-portero-solo-desarrollo-local");
  });
});
