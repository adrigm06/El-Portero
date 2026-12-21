import Link from "next/link";
import type { ProgresoNivel } from "@/lib/db/types";
import { NIVELES, type Nivel } from "@/lib/schemas";
import { IconoCandado, IconoCheck } from "@/components/icons";
import { cx } from "@/components/ui";

interface LevelTabsProps {
  actual: Nivel;
  hrefs?: (nivel: Nivel) => string;
  progreso?: ProgresoNivel[] | null;
  ariaLabel: string;
  className?: string;
}

function hrefPorDefecto(nivel: Nivel): string {
  return `/jugar/${nivel}`;
}

export function LevelTabs({
  actual,
  hrefs = hrefPorDefecto,
  progreso,
  ariaLabel,
  className,
}: LevelTabsProps) {
  return (
    <nav aria-label={ariaLabel} className={cx("w-full", className)}>
      <ol className="grid max-w-md grid-cols-5 gap-2">
        {NIVELES.map((nivel) => {
          const esActual = nivel === actual;
          const entrada = progreso?.find((item) => item.nivel === nivel);
          const superado = entrada?.superado ?? false;
          const bloqueado = entrada ? !entrada.desbloqueado : false;
          const estadoTexto = superado
            ? "superado"
            : bloqueado
              ? "bloqueado"
              : entrada
                ? "disponible"
                : null;

          return (
            <li key={nivel}>
              <Link
                href={hrefs(nivel)}
                aria-current={esActual ? "page" : undefined}
                className={cx(
                  "flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 font-mono text-xs font-semibold transition-colors",
                  esActual
                    ? "border-brass-300/70 bg-brass-300/15 text-brass-100 shadow-[0_10px_30px_-18px_rgba(232,176,74,0.75)]"
                    : "border-brass-500/20 bg-ink-900/60 text-cream-200 hover:border-brass-400/50 hover:bg-ink-800 hover:text-cream-50",
                )}
              >
                <span className="sr-only">
                  {estadoTexto ? `Nivel ${nivel}: ${estadoTexto}` : `Nivel ${nivel}`}
                </span>
                <span aria-hidden="true">{nivel}</span>
                {superado ? (
                  <IconoCheck className="h-3.5 w-3.5 text-sage-400" />
                ) : bloqueado ? (
                  <IconoCandado className="h-3.5 w-3.5 text-cream-400" />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
