"use client";

import { useEffect, useState } from "react";
import type { ProgresoNivel } from "@/lib/db/types";
import type { InfoNivelPublica } from "@/lib/game/types";
import { obtenerProgreso } from "@/components/api-client";
import { LevelCard, type EstadoNivel } from "@/components/LevelCard";
import { cx } from "@/components/ui";

interface LevelsPanelProps {
  niveles: InfoNivelPublica[];
  className?: string;
}

/** The five doors on the landing page, with progress fetched client-side. */
export function LevelsPanel({ niveles, className }: LevelsPanelProps) {
  const [progreso, setProgreso] = useState<ProgresoNivel[] | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let activo = true;
    obtenerProgreso().then((resultado) => {
      if (!activo) return;
      if (resultado.ok) {
        setProgreso(resultado.data.progreso);
      } else {
        setFallo(true);
      }
    });
    return () => {
      activo = false;
    };
  }, []);

  function estadoDe(nivel: InfoNivelPublica["id"]): {
    estado: EstadoNivel;
    mejorMensajes: number | null;
  } {
    const entrada = progreso?.find((item) => item.nivel === nivel);
    if (entrada) {
      const estado: EstadoNivel = entrada.superado
        ? "superado"
        : entrada.desbloqueado
          ? "disponible"
          : "bloqueado";
      return { estado, mejorMensajes: entrada.mejorMensajes };
    }
    if (nivel === 1) return { estado: "disponible", mejorMensajes: null };
    return { estado: fallo ? "bloqueado" : "desconocido", mejorMensajes: null };
  }

  return (
    <div className={className}>
      {fallo ? (
        <p
          role="status"
          className="mb-4 rounded-xl border border-brass-500/20 bg-ink-900/60 px-4 py-3 text-sm leading-relaxed text-cream-300"
        >
          No hemos podido consultar tu progreso. Puedes entrar igualmente al nivel 1.
        </p>
      ) : null}

      <ul className={cx("space-y-3")} aria-busy={progreso === null && !fallo}>
        {niveles.map((nivel) => {
          const { estado, mejorMensajes } = estadoDe(nivel.id);
          return (
            <li key={nivel.id}>
              <LevelCard nivel={nivel} estado={estado} mejorMensajes={mejorMensajes} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
