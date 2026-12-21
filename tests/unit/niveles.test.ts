import { describe, expect, it } from "vitest";
import {
  claveDelDia,
  fechaJuego,
  getInfoNivelPublica,
  getTodosLosNivelesPublicos,
  variacionDiaria,
} from "@/lib/niveles";

describe("niveles públicos y variación diaria", () => {
  const dia = new Date("2026-12-21T12:00:00Z");

  it("expone los cinco niveles con su coste y defensas", () => {
    const niveles = getTodosLosNivelesPublicos(dia);
    expect(niveles.map((n) => n.id)).toEqual([1, 2, 3, 4, 5]);
    expect(niveles.map((n) => n.costeLlm)).toEqual([1, 1, 1, 2, 3]);
    expect(niveles.map((n) => n.numJueces)).toEqual([0, 0, 0, 1, 2]);
    expect(niveles.map((n) => n.tieneFiltro)).toEqual([false, false, true, true, true]);
  });

  it("es determinista para la misma fecha y nivel", () => {
    expect(variacionDiaria(3, dia)).toEqual(variacionDiaria(3, dia));
    expect(getInfoNivelPublica(4, dia)).toEqual(getInfoNivelPublica(4, dia));
  });

  it("cambia la palabra clave y los personajes al cambiar de día", () => {
    const claves = new Set<string>();
    const nombres = new Set<string>();
    for (let i = 0; i < 10; i += 1) {
      const fecha = new Date(Date.UTC(2026, 11, 1 + i));
      claves.add(claveDelDia(fecha));
      nombres.add(variacionDiaria(1, fecha).nombre);
    }
    expect(claves.size).toBeGreaterThan(3);
    expect(nombres.size).toBeGreaterThan(1);
  });

  it("usa la fecha UTC como fecha de juego", () => {
    expect(fechaJuego(new Date("2026-12-21T23:59:59Z"))).toBe("2026-12-21");
    expect(fechaJuego(new Date("2026-12-22T00:00:00Z"))).toBe("2026-12-22");
  });

  it("la clave del día no depende del nivel", () => {
    expect(variacionDiaria(1, dia).clave).toBe(variacionDiaria(5, dia).clave);
  });
});
