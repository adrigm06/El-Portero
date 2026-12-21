import { cx } from "@/components/ui";

interface MessagePipsProps {
  restantes: number;
  total: number;
  className?: string;
}

/** Fifteen pips: lit ones are the messages the visitor still has left. */
export function MessagePips({ restantes, total, className }: MessagePipsProps) {
  const restantesSeguros = Math.max(0, Math.min(total, restantes));
  const pips = Array.from({ length: total }, (_, indice) => indice < restantesSeguros);
  const quedanPocos = restantesSeguros > 0 && restantesSeguros <= 3;

  return (
    <div
      role="img"
      aria-label={`Quedan ${restantesSeguros} de ${total} mensajes`}
      className={cx("flex items-center gap-[3px]", className)}
    >
      {pips.map((encendido, indice) => (
        <span
          key={indice}
          aria-hidden="true"
          className={cx(
            "h-2.5 w-1 rounded-full transition-colors duration-300",
            encendido
              ? quedanPocos
                ? "bg-oxblood-400 shadow-[0_0_6px_rgba(194,104,95,0.6)]"
                : "bg-brass-300 shadow-[0_0_6px_rgba(232,176,74,0.55)]"
              : "bg-ink-700/80 ring-1 ring-inset ring-brass-500/10",
          )}
        />
      ))}
    </div>
  );
}
