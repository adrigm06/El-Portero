/**
 * Comprueba la configuración de El Portero sin imprimir secretos:
 * presencia de claves, conexión con Supabase y si la migración SQL está aplicada.
 *
 * Uso: npm run comprobar:supabase
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const raiz = path.resolve(import.meta.dirname, "..");
for (const archivo of [".env.local", ".env"]) {
  const ruta = path.join(raiz, archivo);
  if (existsSync(ruta)) {
    process.loadEnvFile(ruta);
    break;
  }
}

function siNo(valor: boolean): string {
  return valor ? "sí" : "no";
}

const url = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

console.log("Configuración de El Portero");
console.log("---------------------------");
console.log(`- LLM_PROVIDER: ${process.env.LLM_PROVIDER?.trim() || "auto (NVIDIA → Groq → local)"}`);
console.log(`- NVIDIA_API_KEY: ${siNo(Boolean(process.env.NVIDIA_API_KEY?.trim()))} (modelo: ${process.env.NVIDIA_MODEL?.trim() || "z-ai/glm-5.3-flash"})`);
console.log(`- GROQ_API_KEY: ${siNo(Boolean(process.env.GROQ_API_KEY?.trim()))} (modelo: ${process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b"})`);
console.log(`- SESSION_SECRET: ${siNo((process.env.SESSION_SECRET?.trim().length ?? 0) >= 16)} (mínimo 16 caracteres)`);
console.log(`- CRON_SECRET: ${siNo(Boolean(process.env.CRON_SECRET?.trim()))}`);

if (!url || !serviceRoleKey) {
  console.log("- Supabase: sin configurar → se usa el repositorio en memoria (solo desarrollo/tests).");
  process.exit(0);
}

const cliente = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let todoOk = true;
const tablas = ["partidas", "mensajes", "cuota_llm"];
for (const tabla of tablas) {
  const respuesta = await cliente.from(tabla).select("*").limit(1);
  if (respuesta.error) {
    todoOk = false;
    console.log(`- tabla ${tabla}: ERROR ${respuesta.error.code} — ${respuesta.error.message}`);
  } else {
    console.log(`- tabla ${tabla}: OK`);
  }
}

const reserva = await cliente.rpc("reservar_turno", {
  p_partida: "00000000-0000-0000-0000-000000000000",
  p_session: "comprobacion",
  p_max: 15,
});
if (reserva.error) {
  todoOk = false;
  console.log(`- función reservar_turno: ERROR ${reserva.error.code} — ${reserva.error.message}`);
} else {
  const data = reserva.data as { ok?: boolean; motivo?: string } | null;
  const esperado = data?.ok === false && data?.motivo === "no_encontrada";
  if (!esperado) todoOk = false;
  console.log(`- función reservar_turno: ${esperado ? "OK" : "respuesta inesperada"}`);
}

const limpieza = await cliente.rpc("limpiar_datos_antiguos", { p_dias: 3650 });
if (limpieza.error) {
  todoOk = false;
  console.log(`- función limpiar_datos_antiguos: ERROR ${limpieza.error.code} — ${limpieza.error.message}`);
} else {
  console.log("- función limpiar_datos_antiguos: OK");
}

const cuota = await cliente.rpc("consumir_cuota", {
  p_ip_hash: "comprobacion-migracion",
  p_coste: 1,
  p_limite_ip: 6,
  p_limite_global: 30,
});
if (cuota.error) {
  todoOk = false;
  console.log(`- función consumir_cuota: ERROR ${cuota.error.code} — ${cuota.error.message}`);
} else {
  console.log("- función consumir_cuota: OK");
}

if (todoOk) {
  console.log("\nSupabase está listo: tablas, RLS y funciones disponibles.");
  process.exit(0);
}

console.log("\nSupabase no está listo. Ejecuta supabase/migrations/0001_init.sql en el SQL Editor de tu proyecto Supabase y vuelve a lanzar npm run comprobar:supabase.");
process.exit(1);
