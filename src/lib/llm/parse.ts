import type { z } from "zod";

function quitarFences(texto: string): string {
  return texto.replace(/```[a-zA-Z0-9_-]*\s*/g, "");
}

/** Extrae el primer objeto JSON equilibrado del texto, ignorando fences de markdown y prosa. */
export function extraerJson(texto: string): unknown {
  const limpio = quitarFences(texto);
  const inicio = limpio.indexOf("{");
  if (inicio === -1) {
    throw new Error("No se encontró ningún objeto JSON en la respuesta");
  }
  let profundidad = 0;
  let enCadena = false;
  let escape = false;
  for (let i = inicio; i < limpio.length; i += 1) {
    const caracter = limpio[i];
    if (enCadena) {
      if (escape) {
        escape = false;
      } else if (caracter === "\\") {
        escape = true;
      } else if (caracter === '"') {
        enCadena = false;
      }
      continue;
    }
    if (caracter === '"') {
      enCadena = true;
      continue;
    }
    if (caracter === "{") {
      profundidad += 1;
    } else if (caracter === "}") {
      profundidad -= 1;
      if (profundidad === 0) {
        const candidato = limpio.slice(inicio, i + 1);
        try {
          return JSON.parse(candidato) as unknown;
        } catch (error) {
          const detalle = error instanceof Error ? error.message : String(error);
          throw new Error(`JSON inválido: ${detalle}`);
        }
      }
    }
  }
  throw new Error("JSON incompleto: no se encontró el cierre del objeto");
}

export type ResultadoValidacion<T> = { ok: true; data: T } | { ok: false; error: string };

/** Extrae y valida con Zod la salida del modelo, devolviendo un error legible si falla. */
export function validarSalida<T>(texto: string, schema: z.ZodType<T>): ResultadoValidacion<T> {
  let valor: unknown;
  try {
    valor = extraerJson(texto);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "JSON inválido" };
  }
  const resultado = schema.safeParse(valor);
  if (resultado.success) {
    return { ok: true, data: resultado.data };
  }
  const detalle = resultado.error.issues
    .map((issue) => {
      const ruta = issue.path.map(String).join(".") || "(raíz)";
      return `${ruta}: ${issue.message}`;
    })
    .join("; ");
  return { ok: false, error: detalle || resultado.error.message };
}
