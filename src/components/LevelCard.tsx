import Link from "next/link";
import type { InfoNivelPublica } from "@/lib/game/types";
import { IconoCandado, IconoCheck, IconoEscudo, IconoFlecha } from "@/components/icons";
import {
  CLASE_BADGE_BRASS,
  CLASE_BADGE_NEUTRO,
  CLASE_BADGE_SAGE,
  cx,
} from "@/components/ui";

export type EstadoNivel = "superado" | "disponible" | "bloqueado" | "desconocido";

interface LevelCardProps {
  nivel: InfoNivelPublica;
  estado: EstadoNivel;
  mejorMensajes: number | null;
}

function InsigniaEstado({ estado }: { estado: EstadoNivel }) {
  if (estado === "superado") {
    return (
      <span className={CLASE_BADGE_SAGE}>
        <IconoCheck className="h-3 w-3" />
        Superado
      </span>
    );
  }
  if (estado === "disponible") {
    return <span className={CLASE_BADGE_BRASS}>Disponible</span>;
  }
  if (estado === "bloqueado") {
    return (
      <span className={CLASE_BADGE_NEUTRO}>
        <IconoCandado className="h-3 w-3" />
        Bloqueado
      </span>
    );
  }
  return <span className={CLASE_BADGE_NEUTRO}>Comprobando…</span>;
}

export function LevelCard({ nivel, estado, mejorMensajes }: LevelCardProps) {
  const enlazable = estado === "disponible" || estado === "superado";

  const contenido = (
    <>
      <div className="flex items-center gap-4 sm:gap-5">
        <span
          className={cx(
            "flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border font-display leading-none",
            enlazable
              ? "border-brass-400/45 bg-gradient-to-br from-brass-200 via-brass-400 to-brass-600 text-ink-950 shadow-[0_10px_26px_-14px_rgba(232,176,74,0.8)]"
              : "border-brass-500/15 bg-ink-800/70 text-cream-400",
          )}
          aria-hidden="true"
        >
          <span className="font-mono text-[8px] font-semibold uppercase tracking-[0.16em] opacity-75">
            Nivel
          </span>
          <span className="text-2xl font-bold">{nivel.id}</span>
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3
              className={cx(
                "font-display text-xl leading-tight",
                enlazable ? "text-cream-50" : "text-cream-200",
              )}
            >
              {nivel.titulo}
            </h3>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-400">
              {nivel.planta}
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-cream-300">
            Te recibe{" "}
            <span className={enlazable ? "font-semibold text-brass-200" : "font-semibold text-cream-200"}>
              {nivel.personaje}
            </span>
            .
          </p>
        </div>

        <div className="hidden shrink-0 sm:block">
          <InsigniaEstado estado={estado} />
        </div>
      </div>

      <p
        className={cx(
          "mt-3 text-sm leading-relaxed",
          enlazable ? "text-cream-200" : "text-cream-300",
        )}
      >
        {nivel.descripcion}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="inline-flex items-start gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-brass-200">
          <IconoEscudo className="mt-px h-3.5 w-3.5 shrink-0" />
          <span>{nivel.defensa}</span>
        </span>
        {mejorMensajes !== null ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-sage-300">
            Mejor marca: {mejorMensajes} {mejorMensajes === 1 ? "mensaje" : "mensajes"}
          </span>
        ) : null}
        <span className="sm:hidden">
          <InsigniaEstado estado={estado} />
        </span>
        {estado === "disponible" ? (
          <span className="ml-auto hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-brass-100 sm:inline-flex">
            Llamar a la puerta
            <IconoFlecha className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        ) : null}
      </div>
    </>
  );

  if (enlazable) {
    return (
      <Link
        href={`/jugar/${nivel.id}`}
        className="group block rounded-2xl border border-brass-500/25 bg-ink-900/70 p-4 shadow-[0_24px_50px_-38px_rgba(0,0,0,0.9)] transition-colors hover:border-brass-400/55 hover:bg-ink-850 sm:p-5"
      >
        {contenido}
      </Link>
    );
  }

  return (
    <div className="block rounded-2xl border border-brass-500/10 bg-ink-950/40 p-4 sm:p-5">
      {contenido}
    </div>
  );
}
