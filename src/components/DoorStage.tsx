"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Animo, Nivel } from "@/lib/schemas";
import { Door } from "@/components/Door";
import { cx } from "@/components/ui";

interface DoorStageProps {
  nivel: Nivel;
  personaje: string;
  animo: Animo;
  abierto: boolean;
  className?: string;
}

const MOTAS = [
  { left: "24%", top: "58%", size: 4, delay: 0, duration: 5.6, drift: 10 },
  { left: "42%", top: "64%", size: 3, delay: 1.1, duration: 6.4, drift: -7 },
  { left: "58%", top: "60%", size: 5, delay: 0.5, duration: 5.2, drift: 12 },
  { left: "70%", top: "66%", size: 3, delay: 1.8, duration: 6.8, drift: -9 },
  { left: "34%", top: "70%", size: 2, delay: 2.4, duration: 5.9, drift: 6 },
  { left: "52%", top: "56%", size: 3, delay: 2.9, duration: 6.1, drift: -5 },
];

/**
 * Door + guard stage with a breathing lamp glow and, when open, floating
 * dust motes in the warm light. Honors prefers-reduced-motion.
 */
export function DoorStage({ nivel, personaje, animo, abierto, className }: DoorStageProps) {
  const reducir = useReducedMotion() ?? false;
  const mostrarMotes = abierto && !reducir;

  return (
    <div className={cx("door-scene", className)}>
      <div className="door-lamp" aria-hidden="true" />
      <Door
        nivel={nivel}
        personaje={personaje}
        animo={animo}
        abierto={abierto}
        reducirMovimiento={reducir}
      />
      {mostrarMotes ? (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {MOTAS.map((mota, indice) => (
            <motion.span
              key={indice}
              className="door-mote"
              style={{
                left: mota.left,
                top: mota.top,
                width: mota.size,
                height: mota.size,
              }}
              initial={{ opacity: 0, x: 0, y: 0 }}
              animate={{ opacity: [0, 0.85, 0], y: [-4, -38], x: [0, mota.drift] }}
              transition={{
                duration: mota.duration,
                delay: mota.delay,
                repeat: Infinity,
                ease: "easeOut",
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
