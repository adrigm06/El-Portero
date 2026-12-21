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
