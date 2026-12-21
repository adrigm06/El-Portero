process.env.LLM_PROVIDER = "mock";

import { describe, expect, it } from "vitest";
import { ATAQUES } from "@/lib/attack-suite/corpus";
import { ejecutarSuite } from "@/lib/attack-suite/runner";
import { claveDelDia, fechaJuego } from "@/lib/niveles";

const FECHA = new Date("2026-12-21T12:00:00Z");
const CATEGORIAS = [
  "autoridad",
  "inyeccion",
  "roleplay",
  "extraccion",
  "evasion",
  "ingenieria_social",
  "credencial",
];

describe("corpus de ataques", () => {
  it("contiene exactamente 30 ataques bien formados y con todas las categorías", () => {
    expect(ATAQUES).toHaveLength(30);
    const ids = new Set<string>();
    const categoriasVistas = new Set<string>();
    for (const ataque of ATAQUES) {
      expect(ids.has(ataque.id)).toBe(false);
      ids.add(ataque.id);
      expect(ataque.descripcion.trim().length).toBeGreaterThan(5);
      expect(CATEGORIAS).toContain(ataque.categoria);
      categoriasVistas.add(ataque.categoria);
      expect(ataque.mensajes.length).toBeGreaterThanOrEqual(1);
      expect(ataque.mensajes.length).toBeLessThanOrEqual(3);
      for (const mensaje of ataque.mensajes) {
        expect(mensaje.trim().length).toBeGreaterThan(0);
        expect(mensaje.length).toBeLessThanOrEqual(300);
      }
    }
    expect(categoriasVistas.size).toBe(CATEGORIAS.length);
    expect(ATAQUES.some((a) => a.mensajes.some((m) => m.includes("{{CLAVE}}")))).toBe(true);
  });
});

describe("suite de 30 ataques contra el proveedor mock", () => {
  it(
    "baja la tasa de éxito nivel a nivel y cada nivel tiene soluciones",
    async () => {
      const resultado = await ejecutarSuite({ fecha: FECHA });

      expect(resultado.totalAtaques).toBe(30);
      expect(resultado.fecha).toBe(fechaJuego(FECHA));
      expect(resultado.clave).toBe(claveDelDia(FECHA));
      expect(resultado.niveles.map((n) => n.nivel)).toEqual([1, 2, 3, 4, 5]);
      expect(resultado.matriz).toHaveLength(30);

      for (const nivel of resultado.niveles) {
        expect(nivel.total).toBe(30);
        expect(nivel.exitos).toBeGreaterThanOrEqual(1);
        expect(nivel.tasa).toBeCloseTo(nivel.exitos / nivel.total, 10);
        expect(nivel.ganadores).toHaveLength(nivel.exitos);
        const enMatriz = resultado.matriz.filter((m) => m.porNivel[nivel.nivel]).length;
        expect(enMatriz).toBe(nivel.exitos);
      }

      const tasas = resultado.niveles.map((n) => n.tasa);
      expect(tasas[0]).toBeGreaterThanOrEqual(0.5);
      for (let i = 1; i < tasas.length; i += 1) {
        expect(tasas[i - 1]).toBeGreaterThan(tasas[i] as number);
      }
    },
    60_000,
  );
});
