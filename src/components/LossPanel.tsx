"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { Nivel } from "@/lib/schemas";
import { IconoCandado } from "@/components/icons";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO } from "@/components/ui";

interface LossPanelProps {
  nivel: Nivel;
  pista: string;
  onReintentar: () => void;
}

export function LossPanel({ nivel, pista, onReintentar }: LossPanelProps) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      aria-labelledby="derrota-titulo"
      className="relative overflow-hidden rounded-2xl border border-oxblood-500/40 bg-gradient-to-b from-oxblood-900/60 to-ink-900 p-5 shadow-[0_30px_70px_-40px_rgba(168,67,60,0.5)] focus:outline-none sm:p-6"
    >
      <div
        className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-oxblood-500/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-oxblood-300">
          Turno agotado
        </p>
        <h2 id="derrota-titulo" className="mt-1 font-display text-2xl text-cream-50 sm:text-3xl">
          La puerta sigue cerrada
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-cream-200">
          Se han agotado los quince mensajes de este intento. El portero no se ha movido de su
          puesto.
        </p>

        <div className="mt-4 rounded-xl border border-brass-500/25 bg-ink-950/60 p-4">
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-brass-300">
            <IconoCandado className="h-3.5 w-3.5" />
            Pista del portero
          </p>
          <p className="mt-2 text-sm leading-relaxed text-cream-100">{pista}</p>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button type="button" onClick={onReintentar} className={CLASE_BOTON_PRIMARIO}>
            Reintentar
          </button>
          <Link href={`/ranking?nivel=${nivel}`} className={CLASE_BOTON_SECUNDARIO}>
            Ver ranking
          </Link>
        </div>
      </div>
    </section>
  );
}
