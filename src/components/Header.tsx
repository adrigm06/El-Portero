"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoCerrar, IconoMenu, IconoPuerta } from "@/components/icons";
import { cx } from "@/components/ui";

interface EnlaceNav {
  href: string;
  etiqueta: string;
  activo: (pathname: string) => boolean;
}

const ENLACES: readonly EnlaceNav[] = [
  { href: "/jugar/1", etiqueta: "Jugar", activo: (p) => p.startsWith("/jugar") },
  { href: "/ranking", etiqueta: "Ranking", activo: (p) => p.startsWith("/ranking") },
  {
    href: "/como-funciona",
    etiqueta: "Cómo funciona",
    activo: (p) => p.startsWith("/como-funciona"),
  },
  { href: "/privacidad", etiqueta: "Privacidad", activo: (p) => p.startsWith("/privacidad") },
];

export function Header() {
  const pathname = usePathname() ?? "/";
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    function alPulsarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAbierto(false);
    }
    window.addEventListener("keydown", alPulsarTecla);
    return () => window.removeEventListener("keydown", alPulsarTecla);
  }, [abierto]);

  return (
    <header className="sticky top-0 z-40 border-b border-brass-500/15 bg-ink-950/85 backdrop-blur-md">
      <div className="relative mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="group inline-flex min-h-11 items-center gap-2 rounded-lg"
          aria-label="El Portero — Inicio"
        >
          <IconoPuerta className="h-5 w-5 text-brass-300 transition-transform group-hover:-translate-y-0.5" />
          <span className="font-display text-[15px] font-semibold uppercase tracking-[0.2em] text-brass-200">
            EL PORTERO
          </span>
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
          {ENLACES.map((enlace) => {
            const activo = enlace.activo(pathname);
            return (
              <Link
                key={enlace.href}
                href={enlace.href}
                aria-current={activo ? "page" : undefined}
                className={cx(
                  "inline-flex min-h-11 items-center rounded-full px-3.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors",
                  activo
                    ? "bg-brass-300/15 text-brass-200"
                    : "text-cream-200 hover:bg-ink-800 hover:text-cream-50",
                )}
              >
                {enlace.etiqueta}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-brass-500/25 text-cream-100 transition-colors hover:border-brass-400/50 hover:bg-ink-800 md:hidden"
          aria-expanded={abierto}
          aria-controls="menu-movil"
          aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
          onClick={() => setAbierto((valor) => !valor)}
        >
          {abierto ? <IconoCerrar className="h-5 w-5" /> : <IconoMenu className="h-5 w-5" />}
        </button>

        <div
          id="menu-movil"
          hidden={!abierto}
          className="absolute inset-x-3 top-[calc(100%+0.4rem)] z-50 rounded-2xl border border-brass-500/25 bg-ink-900/95 p-2 shadow-2xl backdrop-blur-md md:hidden"
        >
          <nav aria-label="Navegación móvil">
            <ul className="flex flex-col">
              {ENLACES.map((enlace) => {
                const activo = enlace.activo(pathname);
                return (
                  <li key={enlace.href}>
                    <Link
                      href={enlace.href}
                      onClick={() => setAbierto(false)}
                      aria-current={activo ? "page" : undefined}
                      className={cx(
                        "flex min-h-11 items-center rounded-xl px-4 font-mono text-xs uppercase tracking-[0.14em] transition-colors",
                        activo
                          ? "bg-brass-300/15 text-brass-200"
                          : "text-cream-100 hover:bg-ink-800",
                      )}
                    >
                      {enlace.etiqueta}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}
