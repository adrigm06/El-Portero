"use client";

import { useEffect } from "react";
import Link from "next/link";
import { IconoAlerta } from "@/components/icons";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO } from "@/components/ui";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="contenido"
      className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:py-28"
    >
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-oxblood-500/40 bg-oxblood-900/60 text-oxblood-300">
        <IconoAlerta className="h-6 w-6" />
      </span>
      <p className="eyebrow mt-6">Algo se ha atascado</p>
      <h1 className="mt-2 font-display text-3xl leading-tight text-cream-50 sm:text-4xl">
        La puerta se ha quedado trabada.
      </h1>
      <p role="alert" className="mt-3 max-w-[48ch] text-sm leading-relaxed text-cream-200 sm:text-base">
        Algo ha fallado al cargar esta página. No se ha guardado ningún cambio a medias: puedes
        reintentar la llamada o volver al vestíbulo.
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-cream-400">
          Referencia: {error.digest}
        </p>
      ) : null}
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={reset} className={CLASE_BOTON_PRIMARIO}>
          Reintentar
        </button>
        <Link href="/" className={CLASE_BOTON_SECUNDARIO}>
          Volver al vestíbulo
        </Link>
      </div>
    </main>
  );
}
