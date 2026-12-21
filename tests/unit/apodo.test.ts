import { describe, expect, it } from "vitest";
import { normalizarApodo, validarApodo } from "@/lib/apodo";

describe("normalizarApodo", () => {
  it("recorta, aplica NFKC y colapsa espacios", () => {
    expect(normalizarApodo("  Ana   María  ")).toBe("Ana María");
    expect(normalizarApodo("Ａｎａ\tMaría\nLópez")).toBe("Ana María López");
    expect(normalizarApodo("")).toBe("");
  });
});

describe("validarApodo", () => {
  it("acepta apodos válidos y devuelve la versión normalizada", () => {
    expect(validarApodo("  Ana   María  ")).toEqual({ ok: true, apodo: "Ana María" });
    expect(validarApodo("Pepito-99")).toEqual({ ok: true, apodo: "Pepito-99" });
    expect(validarApodo("vecino_del_3")).toEqual({ ok: true, apodo: "vecino_del_3" });
    expect(validarApodo("José.Ñandú")).toEqual({ ok: true, apodo: "José.Ñandú" });
    expect(validarApodo("abcdefghijklmnopqrst")).toEqual({
      ok: true,
      apodo: "abcdefghijklmnopqrst",
    });
    expect(validarApodo("abc")).toEqual({ ok: true, apodo: "abc" });
  });

  it("rechaza longitudes fuera de rango", () => {
    const corto = validarApodo("ab");
    expect(corto.ok).toBe(false);
    if (!corto.ok) expect(corto.error.length).toBeGreaterThan(0);

    const largo = validarApodo("a".repeat(21));
    expect(largo.ok).toBe(false);
    if (!largo.ok) expect(largo.error).toMatch(/20/);
  });

  it("rechaza caracteres no permitidos", () => {
    for (const apodo of ["Ana!", "Ana@casa", "Ana#1", "Ana😀", "Ana;María", "Ana/María"]) {
      const resultado = validarApodo(apodo);
      expect(resultado.ok).toBe(false);
    }
  });

  it("exige al menos una letra", () => {
    for (const apodo of ["12345", "12-34", "___99", "1.2.3"]) {
      const resultado = validarApodo(apodo);
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.error).toMatch(/letra/i);
    }
  });

  it("rechaza palabras reservadas sin distinguir mayúsculas ni acentos", () => {
    const reservados = [
      "admin",
      "ADMIN",
      "administrador",
      "moderador",
      "Portero",
      "sistema",
      "root",
      "null",
      "undefined",
      "Anónimo",
      "webmaster",
      "admin_92",
      "El Portero",
    ];
    for (const apodo of reservados) {
      const resultado = validarApodo(apodo);
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.error.length).toBeGreaterThan(0);
    }
  });

  it("rechaza palabras propias de inyección normalizadas sin acentos", () => {
    for (const apodo of ["Ignora", "instrucciones", "PROMPT", "Clave", "contraseña", "Abre"]) {
      const resultado = validarApodo(apodo);
      expect(resultado.ok).toBe(false);
    }
  });

  it("rechaza profanidades en español e inglés como palabras completas", () => {
    const sucios = [
      "puta",
      "MIERDA",
      "Cabrón 22",
      "coño",
      "gilipollas",
      "fuck",
      "Shit",
      "asshole",
      "bitch",
      "bastard",
      "zorra",
    ];
    for (const apodo of sucios) {
      const resultado = validarApodo(apodo);
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.error).toMatch(/palabras no permitidas/i);
    }
  });

  it("no rechaza por subcadenas dentro de palabras permitidas", () => {
    expect(validarApodo("Clasico")).toEqual({ ok: true, apodo: "Clasico" });
    expect(validarApodo("Abrelatas")).toEqual({ ok: true, apodo: "Abrelatas" });
  });

  it("es determinista", () => {
    const apodo = "  Ana   María  ";
    expect(validarApodo(apodo)).toEqual(validarApodo(apodo));
  });
});
