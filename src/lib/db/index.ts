import { crearRepositorioMemoria } from "@/lib/db/memoria";
import { crearRepositorioSupabase } from "@/lib/db/supabase";
import type { Repositorio } from "@/lib/db/types";

export { crearRepositorioMemoria, crearRepositorioSupabase };
export type { ConsultaSupabase, SupabaseLike } from "@/lib/db/supabase";

interface GlobalRepositorio {
  __porteroRepositorioSupabase?: Repositorio;
  __porteroRepositorioMemoria?: Repositorio;
  __porteroAvisoMemoriaProduccion?: boolean;
}

const almacenGlobal = globalThis as typeof globalThis & GlobalRepositorio;

/**
 * Devuelve el repositorio del proceso: Supabase si hay credenciales de servicio,
 * o el almacén en memoria como respaldo de desarrollo/tests.
 */
export function getRepositorio(): Repositorio {
  const url = process.env.SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && clave) {
    if (!almacenGlobal.__porteroRepositorioSupabase) {
      almacenGlobal.__porteroRepositorioSupabase = crearRepositorioSupabase(url, clave);
    }
    return almacenGlobal.__porteroRepositorioSupabase;
  }

  if (!almacenGlobal.__porteroRepositorioMemoria) {
    almacenGlobal.__porteroRepositorioMemoria = crearRepositorioMemoria();
  }

  if (
    process.env.NODE_ENV === "production" &&
    !almacenGlobal.__porteroAvisoMemoriaProduccion
  ) {
    almacenGlobal.__porteroAvisoMemoriaProduccion = true;
    console.warn(
      "Repositorio en memoria en producción: los datos son por instancia y no persistentes. Configura SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return almacenGlobal.__porteroRepositorioMemoria;
}
