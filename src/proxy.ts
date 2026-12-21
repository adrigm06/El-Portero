import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION } from "@/lib/config";
import { crearTokenSesion, leerSesionDeCookieValor, opcionesCookie } from "@/lib/session";

/**
 * Garantiza que toda página y API de juego tenga una cookie de sesión firmada.
 * Si la cookie falta, está caducada o la firma no cuadra, se emite una sesión nueva.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const valor = request.cookies.get(COOKIE_SESION)?.value;
  const sid = await leerSesionDeCookieValor(valor);
  if (sid) return NextResponse.next();

  const { token } = await crearTokenSesion();
  request.cookies.set(COOKIE_SESION, token);
  const response = NextResponse.next({ request: { headers: request.headers } });
  const esHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  response.cookies.set(COOKIE_SESION, token, {
    ...opcionesCookie(),
    secure: esHttps,
  });
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
