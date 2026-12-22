"use client";

import { motion } from "framer-motion";
import type { Animo, Nivel } from "@/lib/schemas";
import { DoorArt } from "@/components/DoorArt";
import { Guard } from "@/components/Guard";

interface DoorProps {
  nivel: Nivel;
  personaje: string;
  animo: Animo;
  abierto: boolean;
  reducirMovimiento: boolean;
}

/**
 * Tall wooden door with a brass number plate, peephole guard, nameplate,
 * hinges, knob and a warm light leak. Decorative (aria-hidden).
 */
export function Door({ nivel, personaje, animo, abierto, reducirMovimiento }: DoorProps) {
  const angulo = abierto ? (reducirMovimiento ? 0 : 68) : 0;
  const opacidadHoja = abierto && reducirMovimiento ? 0.18 : 1;

  return (
    <div className="door-frame" data-nivel={nivel} aria-hidden="true">
      <div className="door-recess">
        <div className="door-chamber" data-open={abierto ? "true" : "false"} data-nivel={nivel} />
        <motion.div
          className="door-leaf"
          data-nivel={nivel}
          initial={false}
          animate={{ rotateY: angulo, opacity: opacidadHoja }}
          transition={
            reducirMovimiento
              ? { duration: 0 }
              : { duration: 1.5, ease: [0.22, 1, 0.36, 1] }
          }
        >
          <DoorArt nivel={nivel} />

          {nivel <= 2 ? (
            <>
              <span className="door-panel" style={{ left: "14%", right: "14%", top: "12%", height: "9%" }} />
              <span className="door-panel" style={{ left: "14%", right: "14%", top: "24%", height: "44%" }} />
              <span className="door-panel" style={{ left: "14%", right: "14%", top: "72%", height: "21%" }} />
            </>
          ) : null}

          <span className="door-number" data-nivel={nivel}>
            <small>Nivel</small>
            {nivel}
          </span>

          <div className="door-peephole" data-nivel={nivel}>
            <div className="door-peephole-glass">
              <Guard animo={animo} className="block h-auto w-[96%]" />
            </div>
          </div>

          <span className="door-nameplate" data-nivel={nivel}>{personaje}</span>

          <div className="door-handle">
            <span className="door-handle-plate" />
            <span className="door-handle-knob" />
          </div>

          <span className="door-hinge" style={{ top: "16%" }} />
          <span className="door-hinge" style={{ top: "46%" }} />
          <span className="door-hinge" style={{ top: "76%" }} />
        </motion.div>
      </div>

      <div className="door-leak" data-nivel={nivel} />
      <div className="door-bloom" data-open={abierto ? "true" : "false"} />
    </div>
  );
}
