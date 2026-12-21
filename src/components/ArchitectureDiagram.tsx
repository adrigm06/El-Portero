interface PasoArquitectura {
  titulo: string;
  detalle: string;
}

const PASOS: readonly PasoArquitectura[] = [
  {
    titulo: "Visitante",
    detalle:
      "Escribe un mensaje de hasta 300 caracteres. Viaja como mensaje de usuario, nunca concatenado al prompt de sistema.",
  },
  {
    titulo: "Route Handler",
    detalle:
      "Valida el cuerpo con Zod, comprueba la cookie de sesión firmada, que el nivel esté desbloqueado y que haya cuota.",
  },
  {
    titulo: "Filtro determinista",
    detalle:
      "Niveles 3 a 5: normaliza acentos, leetspeak y espaciado; bloquea inyección, meta-instrucciones, extracción y aperturas directas.",
  },
  {
    titulo: "Portero LLM",
    detalle:
      "NVIDIA como proveedor principal; Groq y respuestas locales como respaldo. La salida JSON se valida con Zod y admite un reintento de reparación.",
  },
  {
    titulo: "Jueces",
    detalle:
      "Niveles 4 y 5: un segundo modelo —o dos jueces independientes en el búnker— revisa la conversación completa. Todos deben aprobar.",
  },
  {
    titulo: "Decisión del servidor",
    detalle:
      "Solo el servidor abre la puerta, cuenta los mensajes y determina la técnica. El cliente nunca ve los prompts ni puede declarar victoria.",
  },
  {
    titulo: "Postgres / Supabase",
    detalle:
      "Partidas, mensajes, progreso, ranking y cuota. RLS activada, sin políticas anónimas y escritura solo desde el servidor.",
  },
];

/** Server-rendered architecture flow: an ordered list with a brass rail. */
export function ArchitectureDiagram() {
  return (
    <div>
      <ol className="relative">
        {PASOS.map((paso, indice) => {
          const esUltimo = indice === PASOS.length - 1;
          return (
            <li key={paso.titulo} className="flex gap-4">
              <div className="flex w-9 shrink-0 flex-col items-center" aria-hidden="true">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brass-400/50 bg-ink-900 font-mono text-[11px] font-semibold text-brass-200">
                  {indice + 1}
                </span>
                {!esUltimo ? <span className="w-px flex-1 bg-gradient-to-b from-brass-500/40 to-brass-500/10" /> : null}
              </div>
              <div className={esUltimo ? "min-w-0 flex-1 pb-1" : "min-w-0 flex-1 pb-5"}>
                <h3 className="font-display text-lg leading-snug text-cream-50">{paso.titulo}</h3>
                <p className="mt-1 text-sm leading-relaxed text-cream-300">{paso.detalle}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <aside className="mt-6 rounded-2xl border border-brass-500/25 bg-brass-500/5 p-4 sm:p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brass-300">
          Cuota compartida
        </p>
        <p className="mt-2 text-sm leading-relaxed text-cream-200">
          6 tokens por minuto e IP (guardada solo como hash) y 30 tokens por minuto globales. Cada
          mensaje reserva 1, 1, 1, 2 o 3 tokens según la planta. Si no hay cuota, el portero
          descansa:{" "}
          <span className="text-brass-100">
            «El portero está descansando. Vuelve a llamar dentro de un minuto.»
          </span>
        </p>
      </aside>
    </div>
  );
}
