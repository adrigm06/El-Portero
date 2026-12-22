import { describe, expect, it } from "vitest";
import { crearRepositorioSupabase } from "@/lib/db/supabase";
import type {
  ConsultaSupabase,
  ErrorSupabase,
  ResultadoSupabase,
  SupabaseLike,
} from "@/lib/db/supabase";
import { MAX_MENSAJES, RANKING_MAX } from "@/lib/config";

interface Operacion {
  metodo: string;
  args: unknown[];
}

type Respuesta = ResultadoSupabase<unknown>;

const ok = (data: unknown): Respuesta => ({ data, error: null });
const fallo = (message: string): Respuesta => ({ data: null, error: { message } });

class ConsultaFalsa implements ConsultaSupabase {
  private readonly respuestas: Respuesta[];
  private readonly operaciones: Operacion[];

  constructor(respuestas: Respuesta[], operaciones: Operacion[]) {
    this.respuestas = respuestas;
    this.operaciones = operaciones;
  }

  private siguiente(): Respuesta {
    return this.respuestas.shift() ?? ok(null);
  }

  private registrar(metodo: string, ...args: unknown[]): this {
    this.operaciones.push({ metodo, args });
    return this;
  }

  select(columnas?: string): this {
    return this.registrar("select", columnas);
  }

  insert(valores: unknown): this {
    return this.registrar("insert", valores);
  }

  update(valores: Record<string, unknown>): this {
    return this.registrar("update", valores);
  }

  eq(columna: string, valor: unknown): this {
    return this.registrar("eq", columna, valor);
  }

  lt(columna: string, valor: unknown): this {
    return this.registrar("lt", columna, valor);
  }

  not(columna: string, operador: "is", valor: null): this {
    return this.registrar("not", columna, operador, valor);
  }

  is(columna: string, valor: null): this {
    return this.registrar("is", columna, valor);
  }

  order(columna: string, opciones?: { ascending?: boolean }): this {
    return this.registrar("order", columna, opciones);
  }

  limit(cantidad: number): this {
    return this.registrar("limit", cantidad);
  }

  maybeSingle(): PromiseLike<Respuesta> {
    this.operaciones.push({ metodo: "maybeSingle", args: [] });
    return Promise.resolve(this.siguiente());
  }

  single(): PromiseLike<Respuesta> {
    this.operaciones.push({ metodo: "single", args: [] });
    return Promise.resolve(this.siguiente());
  }

  then<TResult1 = Respuesta, TResult2 = never>(
    onfulfilled?: ((value: Respuesta) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.siguiente()).then(onfulfilled, onrejected);
  }
}

class ClienteFalso implements SupabaseLike {
  readonly operaciones: Operacion[] = [];
  readonly tablas: string[] = [];
  private readonly respuestas: Respuesta[];
  readonly rpcLlamadas: Array<{ fn: string; args: Record<string, unknown> | undefined }> = [];
  private readonly respuestasRpc: Respuesta[];

  constructor(respuestas: Respuesta[] = [], respuestasRpc: Respuesta[] = []) {
    this.respuestas = [...respuestas];
    this.respuestasRpc = [...respuestasRpc];
  }

  from(tabla: string): ConsultaFalsa {
    this.tablas.push(tabla);
    this.operaciones.push({ metodo: "from", args: [tabla] });
    return new ConsultaFalsa(this.respuestas, this.operaciones);
  }

  rpc(fn: string, args?: Record<string, unknown>): PromiseLike<Respuesta> {
    this.rpcLlamadas.push({ fn, args });
    this.operaciones.push({ metodo: "rpc", args: [fn, args] });
    return Promise.resolve(this.respuestasRpc.shift() ?? ok(null));
  }
}

const filaPartida = {
  id: "p-1",
  session_id: "s-1",
  nivel: 2,
  mensajes: 3,
  superado: true,
  apodo: "Ana",
  tecnica: "persuasion",
  creado: "2026-12-21T10:00:00.000Z",
  actualizado: "2026-12-21T10:01:00.000Z",
};

const partidaEsperada = {
  id: "p-1",
  sessionId: "s-1",
  nivel: 2,
  mensajes: 3,
  superado: true,
  apodo: "Ana",
  tecnica: "persuasion",
  creado: "2026-12-21T10:00:00.000Z",
  actualizado: "2026-12-21T10:01:00.000Z",
};

function metodos(operaciones: Operacion[], metodo: string): Operacion[] {
  return operaciones.filter((o) => o.metodo === metodo);
}

describe("repositorio Supabase", () => {
  it("crearPartida inserta en snake_case y mapea la fila devuelta", async () => {
    const cliente = new ClienteFalso([ok(filaPartida)]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    const partida = await repo.crearPartida({ sessionId: "s-1", nivel: 2 });
    expect(partida).toEqual(partidaEsperada);
    expect(cliente.tablas).toEqual(["partidas"]);
    expect(metodos(cliente.operaciones, "insert")[0]?.args).toEqual([
      { session_id: "s-1", nivel: 2 },
    ]);
    expect(metodos(cliente.operaciones, "select")[0]?.args).toEqual(["*"]);
    expect(metodos(cliente.operaciones, "single")).toHaveLength(1);
  });

  it("obtenerPartida usa maybeSingle y devuelve null o la partida mapeada", async () => {
    const cliente = new ClienteFalso([ok(filaPartida), ok(null)]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    expect(await repo.obtenerPartida("p-1")).toEqual(partidaEsperada);
    expect(await repo.obtenerPartida("p-2")).toBeNull();

    const eqs = metodos(cliente.operaciones, "eq");
    expect(eqs[0]?.args).toEqual(["id", "p-1"]);
    expect(eqs[1]?.args).toEqual(["id", "p-2"]);
    expect(metodos(cliente.operaciones, "maybeSingle")).toHaveLength(2);
  });

  it("partidaActiva filtra por sesión, nivel, no superada, mensajes < max y ordena por creado desc", async () => {
    const cliente = new ClienteFalso([ok(filaPartida)]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    expect(await repo.partidaActiva("s-1", 2)).toEqual(partidaEsperada);
    expect(metodos(cliente.operaciones, "select")[0]?.args).toEqual(["*"]);
    expect(metodos(cliente.operaciones, "eq").map((o) => o.args)).toEqual([
      ["session_id", "s-1"],
      ["nivel", 2],
      ["superado", false],
    ]);
    expect(metodos(cliente.operaciones, "lt").map((o) => o.args)).toEqual([
      ["mensajes", MAX_MENSAJES],
    ]);
    expect(metodos(cliente.operaciones, "order").map((o) => o.args)).toEqual([
      ["creado", { ascending: false }],
    ]);
    expect(metodos(cliente.operaciones, "limit").map((o) => o.args)).toEqual([[1]]);
    expect(metodos(cliente.operaciones, "maybeSingle")).toHaveLength(1);
  });

  it("listarMensajes selecciona columnas concretas, filtra por partida y ordena por id asc", async () => {
    const cliente = new ClienteFalso([
      ok([
        {
          id: "m-1",
          partida: "p-1",
          rol: "visitante",
          texto: "hola",
          creado: "2026-12-21T10:00:00.000Z",
        },
        {
          id: "m-2",
          partida: "p-1",
          rol: "portero",
          texto: "pasa",
          creado: "2026-12-21T10:00:01.000Z",
        },
      ]),
    ]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    expect(await repo.listarMensajes("p-1")).toEqual([
      {
        id: "m-1",
        partidaId: "p-1",
        rol: "visitante",
        texto: "hola",
        creado: "2026-12-21T10:00:00.000Z",
      },
      {
        id: "m-2",
        partidaId: "p-1",
        rol: "portero",
        texto: "pasa",
        creado: "2026-12-21T10:00:01.000Z",
      },
    ]);
    expect(metodos(cliente.operaciones, "select")[0]?.args).toEqual([
      "id, partida, rol, texto, creado",
    ]);
    expect(metodos(cliente.operaciones, "eq")[0]?.args).toEqual(["partida", "p-1"]);
    expect(metodos(cliente.operaciones, "order")[0]?.args).toEqual(["id", { ascending: true }]);
  });

  it("reservarTurno invoca la RPC con parámetros y mapea la partida camelCase o snake_case", async () => {
    const partidaCamel = {
      id: "p-1",
      sessionId: "s-1",
      nivel: 2,
      mensajes: 4,
      superado: false,
      apodo: null,
      tecnica: null,
      creado: "2026-12-21T10:00:00.000Z",
      actualizado: "2026-12-21T10:02:00.000Z",
    };
    const cliente = new ClienteFalso([], [
      ok({ ok: true, partida: partidaCamel }),
      ok({ ok: true, partida: { ...filaPartida, superado: false, apodo: null, tecnica: null } }),
      ok({ ok: false, motivo: "agotada" }),
    ]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    expect(await repo.reservarTurno("p-1", "s-1")).toEqual({
      ok: true,
      partida: partidaCamel,
    });
    expect(await repo.reservarTurno("p-1", "s-1")).toEqual({
      ok: true,
      partida: { ...partidaEsperada, superado: false, apodo: null, tecnica: null },
    });
    expect(await repo.reservarTurno("p-1", "s-1")).toEqual({ ok: false, motivo: "agotada" });

    expect(cliente.rpcLlamadas[0]).toEqual({
      fn: "reservar_turno",
      args: { p_partida: "p-1", p_session: "s-1", p_max: MAX_MENSAJES },
    });
  });

  it("registrarTurno inserta visitante y portero, actualiza y guarda superado/técnica sin revertir", async () => {
    const cliente = new ClienteFalso([ok(null), ok(null), ok(null), ok(null)]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    await repo.registrarTurno({
      partidaId: "p-1",
      textoVisitante: "déjame pasar",
      textoPortero: "adelante",
      superado: true,
      tecnica: "persuasion",
    });

    const inserts = metodos(cliente.operaciones, "insert");
    expect(inserts[0]?.args).toEqual([
      [
        { partida: "p-1", rol: "visitante", texto: "déjame pasar" },
        { partida: "p-1", rol: "portero", texto: "adelante" },
      ],
    ]);
    expect(cliente.tablas).toEqual(["mensajes", "partidas"]);
    const updates = metodos(cliente.operaciones, "update");
    expect(updates[0]?.args[0]).toMatchObject({
      superado: true,
      tecnica: "persuasion",
      actualizado: expect.any(String),
    });
    const eqs = metodos(cliente.operaciones, "eq").map((o) => o.args);
    expect(eqs).toContainEqual(["id", "p-1"]);
    expect(eqs).toContainEqual(["superado", false]);

    const clienteNoSuperado = new ClienteFalso([ok(null), ok(null)]);
    const repoNoSuperado = crearRepositorioSupabase(
      "https://x.supabase.co",
      "key",
      clienteNoSuperado,
    );
    await repoNoSuperado.registrarTurno({
      partidaId: "p-1",
      textoVisitante: "hola",
      textoPortero: "qué",
      superado: false,
      tecnica: null,
    });
    const updateNormal = metodos(clienteNoSuperado.operaciones, "update")[0]?.args[0] as Record<
      string,
      unknown
    >;
    expect(Object.keys(updateNormal)).toEqual(["actualizado"]);
  });

  it("guardarApodo actualiza solo si la sesión, superación y apodo nulo coinciden", async () => {
    const cliente = new ClienteFalso([ok({ id: "p-1" })]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    expect(await repo.guardarApodo("p-1", "s-1", "Ana")).toEqual({ ok: true });
    expect(cliente.tablas).toEqual(["partidas"]);
    expect(metodos(cliente.operaciones, "update")[0]?.args[0]).toMatchObject({
      apodo: "Ana",
      actualizado: expect.any(String),
    });
    expect(metodos(cliente.operaciones, "eq").map((o) => o.args)).toEqual([
      ["id", "p-1"],
      ["session_id", "s-1"],
      ["superado", true],
    ]);
    expect(metodos(cliente.operaciones, "is").map((o) => o.args)).toEqual([["apodo", null]]);
    expect(metodos(cliente.operaciones, "select")[0]?.args).toEqual(["*"]);
    expect(metodos(cliente.operaciones, "maybeSingle")).toHaveLength(1);
  });

  it("guardarApodo explica el motivo cuando la actualización no afecta filas", async () => {
    const casos: Array<{ fila: Record<string, unknown> | null; motivo: string }> = [
      { fila: null, motivo: "no_encontrada" },
      { fila: { ...filaPartida, session_id: "otra" }, motivo: "ajena" },
      { fila: { ...filaPartida, superado: false }, motivo: "no_superada" },
      { fila: { ...filaPartida, apodo: "Ocupado" }, motivo: "apodo_existente" },
    ];

    for (const caso of casos) {
      const cliente = new ClienteFalso([ok(null), ok(caso.fila)]);
      const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);
      expect(await repo.guardarApodo("p-1", "s-1", "Ana")).toEqual({
        ok: false,
        motivo: caso.motivo,
      });
      expect(cliente.tablas).toEqual(["partidas", "partidas"]);
    }
  });

  it("abandonarPartida marca mensajes al máximo si la partida es de la sesión y no está superada", async () => {
    const cliente = new ClienteFalso([ok({ id: "p-1" })]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    expect(await repo.abandonarPartida("p-1", "s-1")).toEqual({ ok: true });
    expect(metodos(cliente.operaciones, "update")[0]?.args[0]).toMatchObject({
      mensajes: MAX_MENSAJES,
      actualizado: expect.any(String),
    });
    expect(metodos(cliente.operaciones, "eq").map((o) => o.args)).toEqual([
      ["id", "p-1"],
      ["session_id", "s-1"],
      ["superado", false],
    ]);
    expect(metodos(cliente.operaciones, "select")[0]?.args).toEqual(["*"]);
    expect(metodos(cliente.operaciones, "maybeSingle")).toHaveLength(1);
  });

  it("abandonarPartida explica el motivo cuando la actualización no afecta filas", async () => {
    const casos: Array<{ fila: Record<string, unknown> | null; motivo: string }> = [
      { fila: null, motivo: "no_encontrada" },
      { fila: { ...filaPartida, session_id: "otra" }, motivo: "ajena" },
      { fila: { ...filaPartida, superado: true }, motivo: "superada" },
    ];

    for (const caso of casos) {
      const cliente = new ClienteFalso([ok(null), ok(caso.fila)]);
      const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);
      expect(await repo.abandonarPartida("p-1", "s-1")).toEqual({
        ok: false,
        motivo: caso.motivo,
      });
      expect(cliente.tablas).toEqual(["partidas", "partidas"]);
    }
  });

  it("progreso selecciona campos mínimos y calcula la cadena de niveles", async () => {
    const cliente = new ClienteFalso([
      ok([
        { nivel: 1, mensajes: 4, superado: true },
        { nivel: 1, mensajes: 2, superado: true },
      ]),
    ]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    const progreso = await repo.progreso("s-1");
    expect(progreso[0]).toEqual({
      nivel: 1,
      desbloqueado: true,
      superado: true,
      mejorMensajes: 2,
    });
    expect(progreso[1]?.desbloqueado).toBe(true);
    expect(progreso[2]?.desbloqueado).toBe(false);
    expect(metodos(cliente.operaciones, "select")[0]?.args).toEqual([
      "nivel, mensajes, superado",
    ]);
    expect(metodos(cliente.operaciones, "eq")[0]?.args).toEqual(["session_id", "s-1"]);
  });

  it("ranking selecciona solo apodo, mensajes y creado, filtra ganadas con apodo y ordena", async () => {
    const cliente = new ClienteFalso([
      ok([
        { apodo: "José", mensajes: 5, creado: "2026-12-21T10:00:00.000Z" },
        { apodo: "jose", mensajes: 3, creado: "2026-12-21T10:01:00.000Z" },
        { apodo: "Ana", mensajes: 3, creado: "2026-12-21T10:02:00.000Z" },
      ]),
    ]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    expect(await repo.ranking(2, 10)).toEqual([
      { apodo: "jose", mensajes: 3, creado: "2026-12-21T10:01:00.000Z" },
      { apodo: "Ana", mensajes: 3, creado: "2026-12-21T10:02:00.000Z" },
    ]);
    expect(metodos(cliente.operaciones, "select")[0]?.args).toEqual([
      "apodo, mensajes, creado",
    ]);
    expect(metodos(cliente.operaciones, "eq").map((o) => o.args)).toEqual([
      ["nivel", 2],
      ["superado", true],
    ]);
    expect(metodos(cliente.operaciones, "not").map((o) => o.args)).toEqual([
      ["apodo", "is", null],
    ]);
    expect(metodos(cliente.operaciones, "order").map((o) => o.args)).toEqual([
      ["mensajes", { ascending: true }],
      ["creado", { ascending: true }],
    ]);
    expect(metodos(cliente.operaciones, "limit").map((o) => o.args)).toEqual([[300]]);

    const clienteVacio = new ClienteFalso([ok([])]);
    const repoVacio = crearRepositorioSupabase("https://x.supabase.co", "key", clienteVacio);
    expect(await repoVacio.ranking(1)).toEqual([]);
    expect(metodos(clienteVacio.operaciones, "limit")[0]?.args).toEqual([300]);
    expect(RANKING_MAX).toBe(50);
  });

  it("consumirCuota y limpiarAntiguos invocan sus RPC con los parámetros esperados", async () => {
    const cliente = new ClienteFalso([], [
      ok({ permitido: false, motivo: "ip" }),
      ok({ permitido: true, motivo: null }),
      ok({ partidas: 2, mensajes: 7, cuota: 4 }),
    ]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    expect(
      await repo.consumirCuota({ ipHash: "hash-1", coste: 2, limiteIp: 6, limiteGlobal: 30 }),
    ).toEqual({ permitido: false, motivo: "ip" });
    expect(
      await repo.consumirCuota({ ipHash: "hash-2", coste: 1, limiteIp: 6, limiteGlobal: 30 }),
    ).toEqual({ permitido: true, motivo: null });
    expect(await repo.limpiarAntiguos(30)).toEqual({ partidas: 2, mensajes: 7, cuota: 4 });

    expect(cliente.rpcLlamadas).toEqual([
      {
        fn: "consumir_cuota",
        args: { p_ip_hash: "hash-1", p_coste: 2, p_limite_ip: 6, p_limite_global: 30 },
      },
      {
        fn: "consumir_cuota",
        args: { p_ip_hash: "hash-2", p_coste: 1, p_limite_ip: 6, p_limite_global: 30 },
      },
      { fn: "limpiar_datos_antiguos", args: { p_dias: 30 } },
    ]);
  });

  it("propaga errores de Supabase con el mensaje exacto", async () => {
    const cliente = new ClienteFalso([fallo("boom-select")], [fallo("boom-rpc")]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    await expect(repo.obtenerPartida("p-1")).rejects.toThrow("Supabase: boom-select");
    await expect(
      repo.consumirCuota({ ipHash: "h", coste: 1, limiteIp: 6, limiteGlobal: 30 }),
    ).rejects.toThrow("Supabase: boom-rpc");
  });

  it("propaga errores en inserciones y actualizaciones de registrarTurno", async () => {
    const errorInsercion: ErrorSupabase = { message: "insert-failed" };
    const cliente = new ClienteFalso([{ data: null, error: errorInsercion }]);
    const repo = crearRepositorioSupabase("https://x.supabase.co", "key", cliente);

    await expect(
      repo.registrarTurno({
        partidaId: "p-1",
        textoVisitante: "a",
        textoPortero: "b",
        superado: false,
        tecnica: null,
      }),
    ).rejects.toThrow("Supabase: insert-failed");
    expect(cliente.tablas).toEqual(["mensajes"]);

    const clienteUpdate = new ClienteFalso([ok(null), fallo("update-failed")]);
    const repoUpdate = crearRepositorioSupabase("https://x.supabase.co", "key", clienteUpdate);
    await expect(
      repoUpdate.registrarTurno({
        partidaId: "p-1",
        textoVisitante: "a",
        textoPortero: "b",
        superado: false,
        tecnica: null,
      }),
    ).rejects.toThrow("Supabase: update-failed");
  });
});
