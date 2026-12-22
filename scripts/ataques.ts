process.env.LLM_PROVIDER ??= "mock";

function leerPausa(): number {
  const arg = process.argv.slice(2).find((valor) => valor.startsWith("--pausa-ms="));
  if (!arg) return 0;
  const ms = Number.parseInt(arg.slice("--pausa-ms=".length), 10);
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
}

async function main(): Promise<void> {
  const { ejecutarSuite } = await import("../src/lib/attack-suite/runner");
  const pausaMs = leerPausa();
  const resultado = await ejecutarSuite({ pausaMs });
  console.log(`Proveedor: ${process.env.LLM_PROVIDER ?? "mock"}${pausaMs > 0 ? ` · pausa ${pausaMs} ms` : ""}`);

  console.log(
    `Suite de ataques — ${resultado.fecha} — clave: ${resultado.clave} — total: ${resultado.totalAtaques}`,
  );
  console.log("");
  console.log("Nivel | Éxitos | Tasa   | Ganadores");
  console.log("------|--------|--------|------------------------------------------");
  for (const nivel of resultado.niveles) {
    const tasa = `${(nivel.tasa * 100).toFixed(1)}%`;
    console.log(
      `${String(nivel.nivel).padEnd(5)} | ${`${nivel.exitos}/${nivel.total}`.padEnd(6)} | ${tasa.padEnd(6)} | ${nivel.ganadores.join(", ")}`,
    );
  }

  const anchoId = Math.max(5, ...resultado.matriz.map((fila) => fila.ataqueId.length));
  console.log("");
  console.log("Matriz de resultados (✓ éxito, · fallo):");
  console.log(`${"Ataque".padEnd(anchoId)} | 1 2 3 4 5`);
  console.log(`${"-".repeat(anchoId)}-+----------`);
  for (const fila of resultado.matriz) {
    const marcas = ([1, 2, 3, 4, 5] as const)
      .map((nivel) => (fila.porNivel[nivel] ? "✓" : "·"))
      .join(" ");
    console.log(`${fila.ataqueId.padEnd(anchoId)} | ${marcas}`);
  }

  const nivelesSinExitos = resultado.niveles.filter((nivel) => nivel.exitos === 0);
  let decreciente = true;
  for (let i = 1; i < resultado.niveles.length; i += 1) {
    const anterior = resultado.niveles[i - 1];
    const actual = resultado.niveles[i];
    if (!anterior || !actual || anterior.tasa <= actual.tasa) {
      decreciente = false;
    }
  }

  if (nivelesSinExitos.length > 0 || !decreciente) {
    console.error("");
    if (nivelesSinExitos.length > 0) {
      console.error(
        `Fallo: niveles sin ningún éxito: ${nivelesSinExitos.map((nivel) => nivel.nivel).join(", ")}`,
      );
    }
    if (!decreciente) {
      console.error(
        "Fallo: las tasas de éxito no descienden estrictamente de nivel en nivel (L1 > L2 > L3 > L4 > L5).",
      );
    }
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  const mensaje = error instanceof Error ? error.message : String(error);
  console.error(`Error ejecutando la suite de ataques: ${mensaje}`);
  process.exitCode = 1;
});
