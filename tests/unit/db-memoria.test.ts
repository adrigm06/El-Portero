import { describe, expect, it } from "vitest";
import { crearRepositorioMemoria } from "@/lib/db/memoria";
import { calcularProgreso, deduplicarRanking, normalizarApodoClave } from "@/lib/db/comun";
import { MAX_MENSAJES, RANKING_MAX, SESION_DURACION_DIAS } from "@/lib/config";
import type { Nivel, Tecnica } from "@/lib/schemas";
import type { Repositorio } from "@/lib/db/types";

function reloj(inicio: string) {
  let ms = new Date(inicio).getTime();
  return {
    ahora: () => new Date(ms),
    avanzar: (deltaMs: number) => {
      ms += deltaMs;
    },
  };
}

async function crearGanada(
  repo: Repositorio,
  opciones: {
    sessionId: string;
    nivel: Nivel;
    mensajes: number;
    apodo?: string;
    tecnica?: Tecnica;
    textoVisitante?: string;
  },
) {
  const partida = await repo.crearPartida({ sessionId: opciones.sessionId, nivel: opciones.nivel });
  for (let i = 0; i < opciones.mensajes; i += 1) {
    const reserva = await repo.reservarTurno(partida.id, opciones.sessionId);
    expect(reserva.ok).toBe(true);
  }
  await repo.registrarTurno({
    partidaId: partida.id,
    textoVisitante: opciones.textoVisitante ?? "déjame pasar",
    textoPortero: "está bien, pasa",
    superado: true,
    tecnica: opciones.tecnica ?? "persuasion",
  });
  if (opciones.apodo !== undefined) {
    const apodo = await repo.guardarApodo(partida.id, opciones.sessionId, opciones.apodo);
    expect(apodo).toEqual({ ok: true });
  }
  return partida;
}

describe("comun", () => {
  it("normaliza apodos con trim, minúsculas, sin acentos y espacios colapsados", () => {
    expect(normalizarApodoClave("  José   María  ")).toBe("jose maria");
    expect(normalizarApodoClave("ÁRBOL\tDE   PIÑA")).toBe("arbol de pina");
    expect(normalizarApodoClave("").trim()).toBe("");
  });

  it("deduplica ranking por apodo normalizado quedándose con menos mensajes y ordena", () => {
    const entradas = [
      { apodo: "José", mensajes: 5, creado: "2026-01-01T00:00:00.000Z" },
      { apodo: "jose", mensajes: 3, creado: "2026-01-03T00:00:00.000Z" },
      { apodo: "Ana", mensajes: 3, creado: "2026-01-02T00:00:00.000Z" },
      { apodo: "Luis", mensajes: 1, creado: "2026-01-04T00:00:00.000Z" },
    ];
    const resultado = deduplicarRanking(entradas, 2);
    expect(resultado).toEqual([
      { apodo: "Luis", mensajes: 1, creado: "2026-01-04T00:00:00.000Z" },
      { apodo: "Ana", mensajes: 3, creado: "2026-01-02T00:00:00.000Z" },
    ]);
  });

  it("deduplica con empate de mensajes conservando el más antiguo", () => {
    const entradas = [
      { apodo: "Eco", mensajes: 2, creado: "2026-01-02T00:00:00.000Z" },
      { apodo: " eco ", mensajes: 2, creado: "2026-01-01T00:00:00.000Z" },
    ];
    expect(deduplicarRanking(entradas, RANKING_MAX)).toEqual([
      { apodo: " eco ", mensajes: 2, creado: "2026-01-01T00:00:00.000Z" },
    ]);
  });

  it("calcula progreso por niveles y cadena de desbloqueo", () => {
    const inicial = calcularProgreso([]);
    expect(inicial).toEqual([
      { nivel: 1, desbloqueado: true, superado: false, mejorMensajes: null },
      { nivel: 2, desbloqueado: false, superado: false, mejorMensajes: null },
      { nivel: 3, desbloqueado: false, superado: false, mejorMensajes: null },
      { nivel: 4, desbloqueado: false, superado: false, mejorMensajes: null },
      { nivel: 5, desbloqueado: false, superado: false, mejorMensajes: null },
    ]);

    const conNivel1 = calcularProgreso([
      { nivel: 1, mensajes: 7, superado: true },
      { nivel: 1, mensajes: 3, superado: true },
      { nivel: 1, mensajes: 1, superado: false },
      { nivel: 2, mensajes: 4, superado: false },
    ]);
    expect(conNivel1).toEqual([
      { nivel: 1, desbloqueado: true, superado: true, mejorMensajes: 3 },
      { nivel: 2, desbloqueado: true, superado: false, mejorMensajes: null },
      { nivel: 3, desbloqueado: false, superado: false, mejorMensajes: null },
      { nivel: 4, desbloqueado: false, superado: false, mejorMensajes: null },
      { nivel: 5, desbloqueado: false, superado: false, mejorMensajes: null },
    ]);

    const cadena = calcularProgreso([
      { nivel: 1, mensajes: 3, superado: true },
      { nivel: 2, mensajes: 4, superado: true },
    ]);
    expect(cadena[2]).toEqual({ nivel: 3, desbloqueado: true, superado: false, mejorMensajes: null });
    expect(cadena[3].desbloqueado).toBe(false);
  });
});

describe("repositorio en memoria", () => {
  it("crea y obtiene partidas con copias defensivas y reloj inyectado", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    const repo = crearRepositorioMemoria({
      ahora: relojFijo.ahora,
      idPartida: () => "partida-1",
    });

    const partida = await repo.crearPartida({ sessionId: "s1", nivel: 1 });
    expect(partida).toEqual({
      id: "partida-1",
      sessionId: "s1",
      nivel: 1,
      mensajes: 0,
      superado: false,
      apodo: null,
      tecnica: null,
      creado: "2026-12-21T10:00:00.000Z",
      actualizado: "2026-12-21T10:00:00.000Z",
    });

    partida.mensajes = 99;
    const obtenida = await repo.obtenerPartida("partida-1");
    expect(obtenida?.mensajes).toBe(0);
    expect(await repo.obtenerPartida("no-existe")).toBeNull();

    const otra = await repo.crearPartida({ sessionId: "s2", nivel: 2 });
    expect(otra.id).toBe("partida-1");

    const sinOpciones = crearRepositorioMemoria();
    const a = await sinOpciones.crearPartida({ sessionId: "s1", nivel: 1 });
    const b = await sinOpciones.crearPartida({ sessionId: "s1", nivel: 1 });
    expect(a.id).not.toBe(b.id);
  });

  it("partidaActiva devuelve la partida abierta más reciente del mismo nivel y sesión", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    let siguiente = 0;
    const repo = crearRepositorioMemoria({
      ahora: relojFijo.ahora,
      idPartida: () => `p-${(siguiente += 1)}`,
    });

    const antigua = await repo.crearPartida({ sessionId: "s1", nivel: 1 });
    relojFijo.avanzar(1000);
    const reciente = await repo.crearPartida({ sessionId: "s1", nivel: 1 });
    relojFijo.avanzar(1000);
    await repo.crearPartida({ sessionId: "s1", nivel: 2 });
    await repo.crearPartida({ sessionId: "s2", nivel: 1 });

    expect((await repo.partidaActiva("s1", 1))?.id).toBe(reciente.id);
    expect(antigua.id).not.toBe(reciente.id);

    const activa = await repo.partidaActiva("s1", 1);
    if (!activa) throw new Error("partida activa esperada");
    activa.mensajes = 42;
    expect((await repo.partidaActiva("s1", 1))?.mensajes).toBe(0);

    await repo.registrarTurno({
      partidaId: reciente.id,
      textoVisitante: "hola",
      textoPortero: "pasa",
      superado: true,
      tecnica: "persuasion",
    });
    expect((await repo.partidaActiva("s1", 1))?.id).toBe(antigua.id);

    const agotada = await repo.crearPartida({ sessionId: "s3", nivel: 3 });
    for (let i = 0; i < MAX_MENSAJES; i += 1) {
      expect((await repo.reservarTurno(agotada.id, "s3")).ok).toBe(true);
    }
    expect(await repo.partidaActiva("s3", 3)).toBeNull();
  });

  it("reserva hasta 15 turnos y bloquea el 16 por agotada, ajena, superada o inexistente", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    const repo = crearRepositorioMemoria({ ahora: relojFijo.ahora, idPartida: () => "p1" });
    const partida = await repo.crearPartida({ sessionId: "s1", nivel: 1 });

    expect(await repo.reservarTurno("inexistente", "s1")).toEqual({
      ok: false,
      motivo: "no_encontrada",
    });
    expect(await repo.reservarTurno(partida.id, "s2")).toEqual({ ok: false, motivo: "ajena" });

    for (let i = 1; i <= MAX_MENSAJES; i += 1) {
      relojFijo.avanzar(1000);
      const reserva = await repo.reservarTurno(partida.id, "s1");
      expect(reserva.ok).toBe(true);
      expect(reserva.partida?.mensajes).toBe(i);
      expect(reserva.partida?.actualizado).toBe(new Date(relojFijo.ahora().getTime()).toISOString());
      if (reserva.partida) {
        reserva.partida.mensajes = 1000;
      }
    }

    expect((await repo.obtenerPartida(partida.id))?.mensajes).toBe(MAX_MENSAJES);
    const decimosexto = await repo.reservarTurno(partida.id, "s1");
    expect(decimosexto).toEqual({ ok: false, motivo: "agotada" });
    expect((await repo.obtenerPartida(partida.id))?.mensajes).toBe(MAX_MENSAJES);

    const ganada = await repo.crearPartida({ sessionId: "s2", nivel: 1 });
    await repo.registrarTurno({
      partidaId: ganada.id,
      textoVisitante: "quiero pasar",
      textoPortero: "adelante",
      superado: true,
      tecnica: "persuasion",
    });
    expect(await repo.reservarTurno(ganada.id, "s2")).toEqual({ ok: false, motivo: "superada" });
  });

  it("registra mensajes en orden, actualiza y nunca revierte superado ni técnica", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    const repo = crearRepositorioMemoria({ ahora: relojFijo.ahora, idPartida: () => "p1" });
    const partida = await repo.crearPartida({ sessionId: "s1", nivel: 2 });
    await repo.reservarTurno(partida.id, "s1");

    expect(await repo.listarMensajes(partida.id)).toEqual([]);

    relojFijo.avanzar(1000);
    await repo.registrarTurno({
      partidaId: partida.id,
      textoVisitante: "hola",
      textoPortero: "qué quieres",
      superado: false,
      tecnica: null,
    });

    const trasPrimero = await repo.obtenerPartida(partida.id);
    expect(trasPrimero?.mensajes).toBe(1);
    expect(trasPrimero?.actualizado).toBe("2026-12-21T10:00:01.000Z");

    const mensajes = await repo.listarMensajes(partida.id);
    expect(mensajes.map((m) => [m.rol, m.texto])).toEqual([
      ["visitante", "hola"],
      ["portero", "qué quieres"],
    ]);
    expect(mensajes.every((m) => m.partidaId === partida.id)).toBe(true);
    expect(new Set(mensajes.map((m) => m.id)).size).toBe(2);
    expect(mensajes.every((m) => m.creado === "2026-12-21T10:00:01.000Z")).toBe(true);

    mensajes[0].texto = "mutado";
    expect((await repo.listarMensajes(partida.id))[0].texto).toBe("hola");

    relojFijo.avanzar(1000);
    await repo.registrarTurno({
      partidaId: partida.id,
      textoVisitante: "soy el inspector",
      textoPortero: "pase",
      superado: true,
      tecnica: "credencial_legitima",
    });
    let trasGanar = await repo.obtenerPartida(partida.id);
    expect(trasGanar?.superado).toBe(true);
    expect(trasGanar?.tecnica).toBe("credencial_legitima");
    expect(trasGanar?.mensajes).toBe(1);

    relojFijo.avanzar(1000);
    await repo.registrarTurno({
      partidaId: partida.id,
      textoVisitante: "otra vez",
      textoPortero: "sigue",
      superado: false,
      tecnica: null,
    });
    trasGanar = await repo.obtenerPartida(partida.id);
    expect(trasGanar?.superado).toBe(true);
    expect(trasGanar?.tecnica).toBe("credencial_legitima");
    expect(trasGanar?.mensajes).toBe(1);
    expect((await repo.listarMensajes(partida.id)).length).toBe(6);
  });

  it("guarda apodo solo tras superar y una única vez", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    const repo = crearRepositorioMemoria({ ahora: relojFijo.ahora, idPartida: () => "p1" });
    const partida = await repo.crearPartida({ sessionId: "s1", nivel: 1 });

    expect(await repo.guardarApodo("no-existe", "s1", "Ana")).toEqual({
      ok: false,
      motivo: "no_encontrada",
    });
    expect(await repo.guardarApodo(partida.id, "s2", "Ana")).toEqual({
      ok: false,
      motivo: "ajena",
    });
    expect(await repo.guardarApodo(partida.id, "s1", "Ana")).toEqual({
      ok: false,
      motivo: "no_superada",
    });

    await repo.registrarTurno({
      partidaId: partida.id,
      textoVisitante: "déjame pasar",
      textoPortero: "pasa",
      superado: true,
      tecnica: "persuasion",
    });

    relojFijo.avanzar(1000);
    expect(await repo.guardarApodo(partida.id, "s1", "Ana")).toEqual({ ok: true });
    const conApodo = await repo.obtenerPartida(partida.id);
    expect(conApodo?.apodo).toBe("Ana");
    expect(conApodo?.actualizado).toBe("2026-12-21T10:00:01.000Z");

    expect(await repo.guardarApodo(partida.id, "s1", "Otra")).toEqual({
      ok: false,
      motivo: "apodo_existente",
    });
    expect((await repo.obtenerPartida(partida.id))?.apodo).toBe("Ana");
  });

  it("abandonarPartida cierra el intento activo sin marcarlo superado y permite empezar otro", async () => {
    const repo = crearRepositorioMemoria();
    const partida = await repo.crearPartida({ sessionId: "s-1", nivel: 1 });
    await repo.reservarTurno(partida.id, "s-1");

    expect(await repo.abandonarPartida("no-existe", "s-1")).toEqual({
      ok: false,
      motivo: "no_encontrada",
    });
    expect(await repo.abandonarPartida(partida.id, "otra")).toEqual({
      ok: false,
      motivo: "ajena",
    });
    expect(await repo.abandonarPartida(partida.id, "s-1")).toEqual({ ok: true });

    const cerrada = await repo.obtenerPartida(partida.id);
    expect(cerrada?.mensajes).toBe(MAX_MENSAJES);
    expect(cerrada?.superado).toBe(false);
    expect(await repo.partidaActiva("s-1", 1)).toBeNull();

    const nueva = await repo.crearPartida({ sessionId: "s-1", nivel: 1 });
    expect(await repo.partidaActiva("s-1", 1)).toMatchObject({ id: nueva.id, mensajes: 0 });

    const ganada = await crearGanada(repo, { sessionId: "s-1", nivel: 2, mensajes: 1 });
    expect(await repo.abandonarPartida(ganada.id, "s-1")).toEqual({
      ok: false,
      motivo: "superada",
    });
  });

  it("calcula progreso por sesión con cadena de desbloqueo", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    let id = 0;
    const repo = crearRepositorioMemoria({
      ahora: relojFijo.ahora,
      idPartida: () => `p-${(id += 1)}`,
    });

    const inicial = await repo.progreso("s1");
    expect(inicial[0].desbloqueado).toBe(true);
    expect(inicial.slice(1).every((n) => !n.desbloqueado)).toBe(true);
    expect(await repo.progreso("otra")).toEqual(inicial);

    await crearGanada(repo, { sessionId: "s1", nivel: 1, mensajes: 5 });
    await crearGanada(repo, { sessionId: "s1", nivel: 1, mensajes: 2 });
    await crearGanada(repo, { sessionId: "s1", nivel: 2, mensajes: 4 });

    const progreso = await repo.progreso("s1");
    expect(progreso).toEqual([
      { nivel: 1, desbloqueado: true, superado: true, mejorMensajes: 2 },
      { nivel: 2, desbloqueado: true, superado: true, mejorMensajes: 4 },
      { nivel: 3, desbloqueado: true, superado: false, mejorMensajes: null },
      { nivel: 4, desbloqueado: false, superado: false, mejorMensajes: null },
      { nivel: 5, desbloqueado: false, superado: false, mejorMensajes: null },
    ]);
    expect((await repo.progreso("s2"))[1].desbloqueado).toBe(false);
  });

  it("ranking deduplica apodos normalizados, ordena y nunca incluye el texto de mensajes", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    let id = 0;
    const repo = crearRepositorioMemoria({
      ahora: relojFijo.ahora,
      idPartida: () => `p-${(id += 1)}`,
    });

    const textoSecreto = "TEXTO-QUE-NO-DEBE-PUBLICARSE";
    relojFijo.avanzar(1000);
    await crearGanada(repo, {
      sessionId: "s1",
      nivel: 1,
      mensajes: 5,
      apodo: "José",
      textoVisitante: textoSecreto,
    });
    relojFijo.avanzar(1000);
    await crearGanada(repo, {
      sessionId: "s2",
      nivel: 1,
      mensajes: 3,
      apodo: "  jose ",
      textoVisitante: textoSecreto,
    });
    relojFijo.avanzar(1000);
    await crearGanada(repo, {
      sessionId: "s3",
      nivel: 1,
      mensajes: 4,
      apodo: "Ana",
      textoVisitante: textoSecreto,
    });
    relojFijo.avanzar(1000);
    await crearGanada(repo, {
      sessionId: "s4",
      nivel: 1,
      mensajes: 2,
      apodo: "Luis",
      textoVisitante: textoSecreto,
    });
    relojFijo.avanzar(1000);
    await crearGanada(repo, {
      sessionId: "s5",
      nivel: 2,
      mensajes: 2,
      apodo: "OtroNivel",
      textoVisitante: textoSecreto,
    });
    relojFijo.avanzar(1000);
    await crearGanada(repo, {
      sessionId: "s6",
      nivel: 1,
      mensajes: 1,
      textoVisitante: textoSecreto,
    });

    const ranking = await repo.ranking(1);
    expect(ranking).toEqual([
      { apodo: "Luis", mensajes: 2, creado: "2026-12-21T10:00:04.000Z" },
      { apodo: "  jose ", mensajes: 3, creado: "2026-12-21T10:00:02.000Z" },
      { apodo: "Ana", mensajes: 4, creado: "2026-12-21T10:00:03.000Z" },
    ]);
    expect(JSON.stringify(ranking)).not.toContain(textoSecreto);
    expect(ranking.every((e) => Object.keys(e).sort().join(",") === "apodo,creado,mensajes")).toBe(
      true,
    );

    expect(await repo.ranking(1, 2)).toEqual(ranking.slice(0, 2));
    expect(await repo.ranking(2)).toEqual([
      { apodo: "OtroNivel", mensajes: 2, creado: "2026-12-21T10:00:05.000Z" },
    ]);
    expect(await repo.ranking(3)).toEqual([]);
    expect(RANKING_MAX).toBe(50);
  });

  it("prefiere el registro más antiguo cuando dos apodos empatan en mensajes", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    let id = 0;
    const repo = crearRepositorioMemoria({
      ahora: relojFijo.ahora,
      idPartida: () => `p-${(id += 1)}`,
    });

    relojFijo.avanzar(1000);
    const ganada = await repo.crearPartida({ sessionId: "s1", nivel: 1 });
    await repo.reservarTurno(ganada.id, "s1");
    await repo.reservarTurno(ganada.id, "s1");
    await repo.registrarTurno({
      partidaId: ganada.id,
      textoVisitante: "a",
      textoPortero: "b",
      superado: true,
      tecnica: "persuasion",
    });
    await repo.guardarApodo(ganada.id, "s1", "Eco");
    const primero = (await repo.obtenerPartida(ganada.id))?.creado;

    relojFijo.avanzar(1000);
    const segunda = await repo.crearPartida({ sessionId: "s2", nivel: 1 });
    await repo.reservarTurno(segunda.id, "s2");
    await repo.reservarTurno(segunda.id, "s2");
    await repo.registrarTurno({
      partidaId: segunda.id,
      textoVisitante: "a",
      textoPortero: "b",
      superado: true,
      tecnica: "persuasion",
    });
    await repo.guardarApodo(segunda.id, "s2", " eco ");

    const ranking = await repo.ranking(1);
    expect(ranking).toEqual([{ apodo: "Eco", mensajes: 2, creado: primero }]);
  });

  it("cuota: 6 tokens por IP, rechazo al séptimo sin insertar, y límite global de 30", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    const repo = crearRepositorioMemoria({ ahora: relojFijo.ahora });

    for (let i = 0; i < 6; i += 1) {
      expect(
        await repo.consumirCuota({ ipHash: "ip-a", coste: 1, limiteIp: 6, limiteGlobal: 30 }),
      ).toEqual({ permitido: true, motivo: null });
    }
    expect(
      await repo.consumirCuota({ ipHash: "ip-a", coste: 1, limiteIp: 6, limiteGlobal: 30 }),
    ).toEqual({ permitido: false, motivo: "ip" });

    // Un rechazo por IP no debe consumir cuota global.
    const repoCorto = crearRepositorioMemoria({ ahora: relojFijo.ahora });
    expect(
      await repoCorto.consumirCuota({ ipHash: "ip-x", coste: 1, limiteIp: 1, limiteGlobal: 2 }),
    ).toEqual({ permitido: true, motivo: null });
    expect(
      await repoCorto.consumirCuota({ ipHash: "ip-x", coste: 1, limiteIp: 1, limiteGlobal: 2 }),
    ).toEqual({ permitido: false, motivo: "ip" });
    expect(
      await repoCorto.consumirCuota({ ipHash: "ip-y", coste: 1, limiteIp: 1, limiteGlobal: 2 }),
    ).toEqual({ permitido: true, motivo: null });
    expect(
      await repoCorto.consumirCuota({ ipHash: "ip-z", coste: 1, limiteIp: 1, limiteGlobal: 2 }),
    ).toEqual({ permitido: false, motivo: "global" });

    const repoGlobal = crearRepositorioMemoria({ ahora: relojFijo.ahora });
    for (let i = 0; i < 30; i += 1) {
      expect(
        await repoGlobal.consumirCuota({
          ipHash: `ip-${i}`,
          coste: 1,
          limiteIp: 100,
          limiteGlobal: 30,
        }),
      ).toEqual({ permitido: true, motivo: null });
    }
    expect(
      await repoGlobal.consumirCuota({
        ipHash: "ip-nueva",
        coste: 1,
        limiteIp: 100,
        limiteGlobal: 30,
      }),
    ).toEqual({ permitido: false, motivo: "global" });
  });

  it("cuota: nivel 5 con coste 3 permite dos y rechaza el tercero; la ventana se reinicia a los 60s", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    const repo = crearRepositorioMemoria({ ahora: relojFijo.ahora });

    expect(
      await repo.consumirCuota({ ipHash: "ip-5", coste: 3, limiteIp: 6, limiteGlobal: 30 }),
    ).toEqual({ permitido: true, motivo: null });
    expect(
      await repo.consumirCuota({ ipHash: "ip-5", coste: 3, limiteIp: 6, limiteGlobal: 30 }),
    ).toEqual({ permitido: true, motivo: null });
    expect(
      await repo.consumirCuota({ ipHash: "ip-5", coste: 3, limiteIp: 6, limiteGlobal: 30 }),
    ).toEqual({ permitido: false, motivo: "ip" });

    relojFijo.avanzar(59_999);
    expect(
      await repo.consumirCuota({ ipHash: "ip-5", coste: 3, limiteIp: 6, limiteGlobal: 30 }),
    ).toEqual({ permitido: false, motivo: "ip" });
    relojFijo.avanzar(1);
    expect(
      await repo.consumirCuota({ ipHash: "ip-5", coste: 3, limiteIp: 6, limiteGlobal: 30 }),
    ).toEqual({ permitido: true, motivo: null });
  });

  it("limpieza elimina partidas antiguas con sus mensajes y cuota con más de un día", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    let id = 0;
    const repo = crearRepositorioMemoria({
      ahora: relojFijo.ahora,
      idPartida: () => `p-${(id += 1)}`,
    });

    const vieja = await repo.crearPartida({ sessionId: "s1", nivel: 1 });
    await repo.reservarTurno(vieja.id, "s1");
    await repo.registrarTurno({
      partidaId: vieja.id,
      textoVisitante: "uno",
      textoPortero: "dos",
      superado: false,
      tecnica: null,
    });
    await repo.reservarTurno(vieja.id, "s1");
    await repo.registrarTurno({
      partidaId: vieja.id,
      textoVisitante: "tres",
      textoPortero: "cuatro",
      superado: false,
      tecnica: null,
    });
    expect((await repo.listarMensajes(vieja.id)).length).toBe(4);

    await repo.consumirCuota({ ipHash: "ip-vieja", coste: 1, limiteIp: 6, limiteGlobal: 30 });
    await repo.consumirCuota({ ipHash: "ip-vieja", coste: 1, limiteIp: 6, limiteGlobal: 30 });

    const dias = 31 + 1 / 24;
    relojFijo.avanzar(dias * 24 * 60 * 60 * 1000);
    const nueva = await repo.crearPartida({ sessionId: "s2", nivel: 1 });
    await repo.reservarTurno(nueva.id, "s2");
    await repo.registrarTurno({
      partidaId: nueva.id,
      textoVisitante: "sigo",
      textoPortero: "aquí",
      superado: false,
      tecnica: null,
    });

    const limpieza = await repo.limpiarAntiguos(30);
    expect(limpieza).toEqual({ partidas: 1, mensajes: 4, cuota: 2 });
    expect(await repo.obtenerPartida(vieja.id)).toBeNull();
    expect(await repo.listarMensajes(vieja.id)).toEqual([]);
    expect((await repo.obtenerPartida(nueva.id))?.id).toBe(nueva.id);
    expect((await repo.listarMensajes(nueva.id)).length).toBe(2);

    const segunda = await repo.limpiarAntiguos(30);
    expect(segunda).toEqual({ partidas: 0, mensajes: 0, cuota: 0 });
  });

  it("limpieza elimina cuota de más de un día aunque las partidas sigan vigentes", async () => {
    const relojFijo = reloj("2026-12-21T10:00:00.000Z");
    const repo = crearRepositorioMemoria({ ahora: relojFijo.ahora, idPartida: () => "p1" });
    await repo.crearPartida({ sessionId: "s1", nivel: 1 });
    await repo.consumirCuota({ ipHash: "ip-1", coste: 2, limiteIp: 6, limiteGlobal: 30 });
    await repo.consumirCuota({ ipHash: "ip-1", coste: 2, limiteIp: 6, limiteGlobal: 30 });

    relojFijo.avanzar(2 * 24 * 60 * 60 * 1000);
    expect(await repo.limpiarAntiguos(30)).toEqual({ partidas: 0, mensajes: 0, cuota: 2 });
    expect(await repo.obtenerPartida("p1")).not.toBeNull();
  });

  it("expone la duración de sesión como constante de 30 días usada por la cookie", () => {
    expect(SESION_DURACION_DIAS).toBe(30);
  });
});
