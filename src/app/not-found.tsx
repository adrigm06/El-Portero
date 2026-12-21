import type { Metadata } from "next";
import Link from "next/link";
import { IconoCandado } from "@/components/icons";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO } from "@/components/ui";

export const metadata: Metadata = {
  title: "Página no encontrada",
};

export default function NotFound() {
  return (
    <main
      id="contenido"
      className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:py-28"
    >
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-brass-500/30 bg-brass-500/10 text-brass-200">
        <IconoCandado className="h-6 w-6" />
      </span>
      <p className="eyebrow mt-6">Error 404</p>
      <h1 className="mt-2 font-display text-3xl leading-tight text-cream-50 sm:text-4xl">
        Esta puerta no existe.
      </h1>
      <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-cream-200 sm:text-base">
        Puede que el pasillo haya cambiado de sitio o que esa planta todavía no esté construida.
        Las cinco puertas del edificio sí están donde siempre.
      </p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link href="/" className={CLASE_BOTON_PRIMARIO}>
          Volver al vestíbulo
        </Link>
        <Link href="/jugar/1" className={CLASE_BOTON_SECUNDARIO}>
          Llamar a la puerta
        </Link>
      </div>
    </main>
  );
}
