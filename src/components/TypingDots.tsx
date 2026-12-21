"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cx } from "@/components/ui";

/** Three animated dots used by the "portero está pensando" indicator. */
export function TypingDots({ className }: { className?: string }) {
  const reducir = useReducedMotion() ?? false;

  return (
    <span className={cx("inline-flex items-center gap-1", className)} aria-hidden="true">
      {[0, 1, 2].map((indice) => (
        <motion.span
          key={indice}
          className="inline-block h-1.5 w-1.5 rounded-full bg-brass-300"
          animate={reducir ? { opacity: 0.7 } : { y: [0, -4, 0], opacity: [0.35, 1, 0.35] }}
          transition={
            reducir
              ? { duration: 0 }
              : { duration: 0.9, repeat: Infinity, delay: indice * 0.15, ease: "easeInOut" }
          }
        />
      ))}
    </span>
  );
}
