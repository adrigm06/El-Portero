import { afterEach, describe, expect, it, vi } from "vitest";
import { extraerIp, hashIp, hashIpDesdeRequest } from "@/lib/ip";

const SECRETO = "secreto-ip-de-prueba-suficientemente-largo";

describe("ip", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("hashea de forma determinista con HMAC-SHA256 en hex de 32 caracteres", async () => {
    const primero = await hashIp("203.0.113.7", SECRETO);
    const segundo = await hashIp("203.0.113.7", SECRETO);
    expect(primero).toBe(segundo);
    expect(primero).toMatch(/^[0-9a-f]{32}$/);
  });

  it("produce hashes distintos para IPs o secretos distintos", async () => {
    const a = await hashIp("203.0.113.7", SECRETO);
    const b = await hashIp("203.0.113.8", SECRETO);
    const c = await hashIp("203.0.113.7", `${SECRETO}-otro`);
    expect(a).not.toBe(b);
    expect(a).not.toBe(c);
  });

  it("usa IP_HASH_SECRET, luego SESSION_SECRET y un secreto de desarrollo", async () => {
    vi.stubEnv("IP_HASH_SECRET", "ip-secret-123456");
    vi.stubEnv("SESSION_SECRET", "session-secret-123456");
    const conIp = await hashIp("1.2.3.4");
    expect(conIp).toBe(await hashIp("1.2.3.4", "ip-secret-123456"));

    vi.stubEnv("IP_HASH_SECRET", "");
    const conSesion = await hashIp("1.2.3.4");
    expect(conSesion).toBe(await hashIp("1.2.3.4", "session-secret-123456"));

    vi.stubEnv("SESSION_SECRET", "");
    const porDefecto = await hashIp("1.2.3.4");
    expect(porDefecto).toBe(await hashIp("1.2.3.4", "dev-secret-el-portero-solo-desarrollo-local"));
  });

  it("extrae la IP de x-forwarded-for, luego x-real-ip y si no existe usa desconocida", () => {
    const xff = new Headers({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1" });
    expect(extraerIp(xff)).toBe("203.0.113.7");

    const real = new Headers({ "x-real-ip": " 198.51.100.9 " });
    expect(extraerIp(real)).toBe("198.51.100.9");

    const ambas = new Headers({
      "x-forwarded-for": "203.0.113.7, 10.0.0.1",
      "x-real-ip": "198.51.100.9",
    });
    expect(extraerIp(ambas)).toBe("203.0.113.7");

    const xffVacia = new Headers({ "x-forwarded-for": " , 10.0.0.1", "x-real-ip": "198.51.100.9" });
    expect(extraerIp(xffVacia)).toBe("198.51.100.9");

    expect(extraerIp(new Headers())).toBe("desconocida");
    expect(extraerIp(new Headers({ "x-real-ip": "   " }))).toBe("desconocida");
  });

  it("recorta la IP extraída a 100 caracteres", () => {
    const larga = "a".repeat(150);
    expect(extraerIp(new Headers({ "x-forwarded-for": larga }))).toBe("a".repeat(100));
    expect(extraerIp(new Headers({ "x-real-ip": larga }))).toHaveLength(100);
  });

  it("hashIpDesdeRequest usa la cabecera extraída", async () => {
    const request = new Request("http://localhost/", {
      headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    });
    expect(await hashIpDesdeRequest(request)).toBe(await hashIp("203.0.113.7"));

    const sinCabeceras = new Request("http://localhost/");
    expect(await hashIpDesdeRequest(sinCabeceras)).toBe(await hashIp("desconocida"));
  });
});
