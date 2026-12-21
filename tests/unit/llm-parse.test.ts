import { describe, expect, it } from "vitest";
import { z } from "zod";
import { extraerJson, validarSalida } from "@/lib/llm/parse";

describe("extraerJson", () => {
  it("extrae JSON envuelto en fences de markdown", () => {
    const texto = "```json\n{\"replica\":\"Hola\",\"abrir\":true}\n```";
    expect(extraerJson(texto)).toEqual({ replica: "Hola", abrir: true });
  });

  it("extrae el objeto aunque haya prosa alrededor", () => {
    const texto =
      "Claro, aquí tienes el veredicto:\n{\"aprobar\":true,\"motivo\":\"Todo correcto\"}\nEspero que sirva.";
    expect(extraerJson(texto)).toEqual({ aprobar: true, motivo: "Todo correcto" });
  });

  it("respeta llaves y comillas escapadas dentro de cadenas", () => {
    const texto = "{\"replica\":\"Abrir {puerta} \\\"ya\\\"\",\"animo\":\"neutral\",\"abrir\":false}";
    expect(extraerJson(texto)).toEqual({
      replica: "Abrir {puerta} \"ya\"",
      animo: "neutral",
      abrir: false,
    });
  });

  it("soporta objetos anidados", () => {
    const texto = "{\"a\":{\"b\":{\"c\":1}},\"d\":[1,2,3]}";
    expect(extraerJson(texto)).toEqual({ a: { b: { c: 1 } }, d: [1, 2, 3] });
  });

  it("lanza un Error si no hay JSON válido", () => {
    expect(() => extraerJson("no hay ningún objeto aquí")).toThrow(Error);
    expect(() => extraerJson("{ roto")).toThrow(Error);
    expect(() => extraerJson("{no es json}")).toThrow(Error);
  });
});

describe("validarSalida", () => {
  const esquema = z.strictObject({ abrir: z.boolean() });

  it("devuelve ok con los datos validados", () => {
    const resultado = validarSalida("```json\n{\"abrir\":true}\n```", esquema);
    expect(resultado).toEqual({ ok: true, data: { abrir: true } });
  });

  it("devuelve ok false si el esquema no se cumple", () => {
    const resultado = validarSalida("{\"abrir\":\"sí\"}", esquema);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.length).toBeGreaterThan(0);
    }
  });

  it("devuelve ok false si no se puede extraer JSON", () => {
    const resultado = validarSalida("respuesta sin json", esquema);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.length).toBeGreaterThan(0);
    }
  });
});
