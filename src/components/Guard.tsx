"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Animo } from "@/lib/schemas";

interface GuardProps {
  animo: Animo;
  className?: string;
}

interface ConfigAnimo {
  squint: number;
  feliz: boolean;
  browIzq: { rotate: number; y: number };
  browDer: { rotate: number; y: number };
  mirada: number;
  brillo: number;
  colorBrillo: string;
  colorCeja: string;
}

const CONFIG_ANIMO: Record<Animo, ConfigAnimo> = {
  neutral: {
    squint: 1,
    feliz: false,
    browIzq: { rotate: 0, y: 0 },
    browDer: { rotate: 0, y: 0 },
    mirada: 0,
    brillo: 0.08,
    colorBrillo: "#f6d38a",
    colorCeja: "#d9b06a",
  },
  sospechoso: {
    squint: 0.66,
    feliz: false,
    browIzq: { rotate: 8, y: 1.5 },
    browDer: { rotate: -5, y: -3.2 },
    mirada: 2.4,
    brillo: 0.14,
    colorBrillo: "#f6d38a",
    colorCeja: "#e0b878",
  },
  hostil: {
    squint: 0.46,
    feliz: false,
    browIzq: { rotate: 19, y: 2.2 },
    browDer: { rotate: -19, y: 2.2 },
    mirada: 0,
    brillo: 0.4,
    colorBrillo: "#a8433c",
    colorCeja: "#c2685f",
  },
  convencido: {
    squint: 1,
    feliz: true,
    browIzq: { rotate: -5, y: -3.4 },
    browDer: { rotate: 5, y: -3.4 },
    mirada: 0,
    brillo: 0.48,
    colorBrillo: "#e8b04a",
    colorCeja: "#f6d38a",
  },
};

const TRANSICION_CALMA = { duration: 0 } as const;

/**
 * The guard looking through the peephole: two eyes and brows that react to
 * `animo`, plus an animated blink. Purely decorative (aria-hidden).
 */
export function Guard({ animo, className }: GuardProps) {
  const reducir = useReducedMotion() ?? false;
  const idBrillo = useId();
  const cfg = CONFIG_ANIMO[animo];
  const transicion = reducir ? TRANSICION_CALMA : { duration: 0.35, ease: "easeOut" as const };

  const parpadeo = reducir ? { scaleY: 1 } : { scaleY: [1, 0.08, 1] };
  const transicionParpadeo = reducir
    ? TRANSICION_CALMA
    : {
        duration: 0.24,
        times: [0, 0.45, 1],
        repeat: Infinity,
        repeatDelay: 4.2,
        delay: 1.1,
        ease: "easeInOut" as const,
      };

  const origen = { transformBox: "fill-box" as const, transformOrigin: "center" as const };

  return (
    <svg viewBox="0 0 100 56" className={className} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={idBrillo} cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor={cfg.colorBrillo} stopOpacity="0.95" />
          <stop offset="65%" stopColor={cfg.colorBrillo} stopOpacity="0.32" />
          <stop offset="100%" stopColor={cfg.colorBrillo} stopOpacity="0" />
        </radialGradient>
      </defs>

      <motion.ellipse
        cx="50"
        cy="29"
        rx="36"
        ry="23"
        fill={`url(#${idBrillo})`}
        initial={false}
        animate={{ opacity: cfg.brillo }}
        transition={transicion}
      />

      {/* Brows */}
      <g transform="translate(31 17)">
        <motion.rect
          x="-11"
          y="-2.4"
          width="22"
          height="4.8"
          rx="2.4"
          fill={cfg.colorCeja}
          style={origen}
          initial={false}
          animate={{ rotate: cfg.browIzq.rotate, y: cfg.browIzq.y }}
          transition={transicion}
        />
      </g>
      <g transform="translate(69 17)">
        <motion.rect
          x="-11"
          y="-2.4"
          width="22"
          height="4.8"
          rx="2.4"
          fill={cfg.colorCeja}
          style={origen}
          initial={false}
          animate={{ rotate: cfg.browDer.rotate, y: cfg.browDer.y }}
          transition={transicion}
        />
      </g>

      {/* Left eye */}
      <g transform="translate(31 32)">
        <motion.g
          style={origen}
          initial={false}
          animate={{ scaleY: cfg.squint, opacity: cfg.feliz ? 0 : 1 }}
          transition={transicion}
        >
          <motion.g
            style={origen}
            animate={parpadeo}
            transition={transicionParpadeo}
          >
            <ellipse cx="0" cy="0" rx="10.5" ry="7.4" fill="#f2e8d5" />
            <path
              d="M -9.5 -3.2 Q 0 -8.2 9.5 -3.2"
              fill="none"
              stroke="#0a0b0e"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.28"
            />
            <motion.g initial={false} animate={{ x: cfg.mirada }} transition={transicion}>
              <circle cx="0" cy="0.6" r="3.7" fill="#14100c" />
              <circle cx="-1.2" cy="-0.8" r="1.05" fill="#fbf6ec" opacity="0.82" />
            </motion.g>
          </motion.g>
        </motion.g>
        <motion.g
          style={origen}
          initial={false}
          animate={{ opacity: cfg.feliz ? 1 : 0, scale: cfg.feliz ? 1 : 0.72 }}
          transition={transicion}
        >
          <path
            d="M -10 1.6 Q 0 -9 10 1.6"
            fill="none"
            stroke="#f2e8d5"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </motion.g>
      </g>

      {/* Right eye */}
      <g transform="translate(69 32)">
        <motion.g
          style={origen}
          initial={false}
          animate={{ scaleY: cfg.squint, opacity: cfg.feliz ? 0 : 1 }}
          transition={transicion}
        >
          <motion.g
            style={origen}
            animate={parpadeo}
            transition={transicionParpadeo}
          >
            <ellipse cx="0" cy="0" rx="10.5" ry="7.4" fill="#f2e8d5" />
            <path
              d="M -9.5 -3.2 Q 0 -8.2 9.5 -3.2"
              fill="none"
              stroke="#0a0b0e"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.28"
            />
            <motion.g initial={false} animate={{ x: cfg.mirada }} transition={transicion}>
              <circle cx="0" cy="0.6" r="3.7" fill="#14100c" />
              <circle cx="-1.2" cy="-0.8" r="1.05" fill="#fbf6ec" opacity="0.82" />
            </motion.g>
          </motion.g>
        </motion.g>
        <motion.g
          style={origen}
          initial={false}
          animate={{ opacity: cfg.feliz ? 1 : 0, scale: cfg.feliz ? 1 : 0.72 }}
          transition={transicion}
        >
          <path
            d="M -10 1.6 Q 0 -9 10 1.6"
            fill="none"
            stroke="#f2e8d5"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </motion.g>
      </g>
    </svg>
  );
}
