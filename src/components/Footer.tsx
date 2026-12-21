import Link from "next/link";
import { IconoPuerta } from "@/components/icons";

const ENLACES_PIE = [
  { href: "/jugar/1", etiqueta: "Jugar" },
  { href: "/ranking", etiqueta: "Ranking" },
  { href: "/como-funciona", etiqueta: "Cómo funciona" },
  { href: "/privacidad", etiqueta: "Privacidad" },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-brass-500/15 bg-ink-950/70">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,0.9fr)]">
        <div>
          <div className="flex items-center gap-2">
            <IconoPuerta className="h-4 w-4 text-brass-300" />
            <span className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-brass-200">
              El Portero
            </span>
          </div>
          <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-cream-200">
            No hay ningún secreto real detrás de la puerta.
          </p>
          <p className="mt-1 max-w-[44ch] text-xs leading-relaxed text-cream-400">
            Un juego sobre inyección de prompts y defensas en profundidad.
          </p>
        </div>

        <nav aria-label="Enlaces del pie">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cream-400">Mapa</p>
          <ul className="mt-2 flex flex-col">
            {ENLACES_PIE.map((enlace) => (
              <li key={enlace.href}>
                <Link
                  href={enlace.href}
                  className="inline-flex min-h-11 items-center text-sm text-cream-200 transition-colors hover:text-brass-200"
                >
                  {enlace.etiqueta}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cream-400">
            Hecho con
          </p>
          <p className="mt-3 text-sm leading-relaxed text-cream-200">
            Next.js · Supabase · NVIDIA/Groq
          </p>
          <p className="mt-2 max-w-[34ch] text-xs leading-relaxed text-cream-400">
            El servidor decide. El cliente solo llama a la puerta.
          </p>
        </div>
      </div>
    </footer>
  );
}
