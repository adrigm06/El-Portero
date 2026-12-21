const SECRETO_IP_DESARROLLO = "dev-secret-el-portero-solo-desarrollo-local";
const encoder = new TextEncoder();

function resolverSecretoIp(secreto?: string): string {
  if (secreto !== undefined) return secreto;
  const deEntorno = process.env.IP_HASH_SECRET || process.env.SESSION_SECRET;
  return deEntorno && deEntorno.length > 0 ? deEntorno : SECRETO_IP_DESARROLLO;
}

function bytesAHex(bytes: Uint8Array): string {
  let salida = "";
  for (const byte of bytes) {
    salida += byte.toString(16).padStart(2, "0");
  }
  return salida;
}

/** HMAC-SHA256 de la IP con secreto de servidor; hex truncado a 32 caracteres. */
export async function hashIp(ip: string, secreto?: string): Promise<string> {
  const clave = await crypto.subtle.importKey(
    "raw",
    encoder.encode(resolverSecretoIp(secreto)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const firma = new Uint8Array(
    await crypto.subtle.sign("HMAC", clave, encoder.encode(ip)),
  );
  return bytesAHex(firma).slice(0, 32);
}

function limpiarValor(valor: string | null): string | null {
  if (valor === null) return null;
  const limpio = valor.trim().slice(0, 100);
  return limpio.length > 0 ? limpio : null;
}

/** Extrae la IP del cliente: primera entrada de x-forwarded-for, luego x-real-ip. */
export function extraerIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const primera = forwarded.split(",")[0] ?? "";
    const ip = limpiarValor(primera);
    if (ip) return ip;
  }

  const real = limpiarValor(headers.get("x-real-ip"));
  if (real) return real;

  return "desconocida";
}

/** Calcula el hash de la IP de una petición web estándar. */
export function hashIpDesdeRequest(request: Request): Promise<string> {
  return hashIp(extraerIp(request.headers));
}
