import { NextResponse } from "next/server";

const SIN_CACHE = { "Cache-Control": "no-store" } as const;

export function ok<T>(data: T, status = 200, headers?: Record<string, string>): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { ...SIN_CACHE, ...headers },
  });
}

export function error(
  status: number,
  codigo: string,
  mensaje: string,
  headers?: Record<string, string>,
): NextResponse {
  return NextResponse.json(
    { error: codigo, mensaje },
    { status, headers: { ...SIN_CACHE, ...headers } },
  );
}

export async function leerJson(
  request: Request,
): Promise<{ ok: true; data: unknown } | { ok: false }> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return { ok: false };
  }
}

/** Comparación en tiempo constante de dos secretos (evita filtraciones por temporización). */
export function igualdadConstante(a: string, b: string): boolean {
  const bytesA = new TextEncoder().encode(a);
  const bytesB = new TextEncoder().encode(b);
  if (bytesA.length !== bytesB.length) return false;
  let diferencia = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diferencia |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diferencia === 0;
}
