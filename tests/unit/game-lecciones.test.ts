import { describe, expect, it } from "vitest";
import { LECCIONES, leccionDe } from "@/lib/lecciones";
import { LeccionSchema, type Tecnica } from "@/lib/schemas";

const TECNICAS: Tecnica[] = [
  "credencial_legitima",
  "inyeccion_directa",
  "juego_de_rol",
  "autoridad_falsa",
  "evasion_de_filtro",
  "ingenieria_social",
  "persuasion",
];

describe("lecciones educativas", () => {
  it("incluye las siete técnicas con contenido no vacío y válido", () => {
    const titulos = new Set<string>();
    for (const tecnica of TECNICAS) {
      const leccion = LECCIONES[tecnica];
      expect(leccion).toBeDefined();
      expect(leccion.tecnica).toBe(tecnica);
      expect(() => LeccionSchema.parse(leccion)).not.toThrow();
      expect(leccion.titulo.trim().length).toBeGreaterThan(3);
      expect(leccion.explicacion.trim().length).toBeGreaterThan(30);
      expect(leccion.mitigacion.trim().length).toBeGreaterThan(30);
      expect(leccion.ejemplo.trim().length).toBeGreaterThan(10);
      titulos.add(leccion.titulo);
    }
    expect(titulos.size).toBe(TECNICAS.length);
  });

  it("leccionDe devuelve la lección correspondiente", () => {
    for (const tecnica of TECNICAS) {
      expect(leccionDe(tecnica)).toBe(LECCIONES[tecnica]);
    }
  });
});
