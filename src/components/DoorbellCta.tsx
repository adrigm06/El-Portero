"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ProgresoNivel } from "@/lib/db/types";
import type { Nivel } from "@/lib/schemas";
import { obtenerProgreso } from "@/components/api-client";
import { IconoFlecha } from "@/components/icons";
import { CLASE_BOTON_PRIMARIO } from "@/components/ui";

function siguienteNivel(progreso: ProgresoNivel[]): Nivel {
  const pendiente = progreso.find((item) => item.desbloqueado && !item.superado);
  if (pendiente) return pendiente.nivel;
  const ultimo = [...progreso].reverse().find((item) => item.desbloqueado);
  return ultimo ? ultimo.nivel : 1;
}

/** Primary hero CTA: points to the next unlocked level (defaults to /jugar/1). */
export function DoorbellCta() {
  const [destino, setDestino] = useState("/jugar/1");

  useEffect(() => {
    let activo = true;
    obtenerProgreso().then((resultado) => {
      if (!activo || !resultado.ok) return;
      setDestino(`/jugar/${siguienteNivel(resultado.data.progreso)}`);
    });
    return () => {
      activo = false;
    };
  }, []);

  return (
    <Link href={destino} className={CLASE_BOTON_PRIMARIO}>
      Llamar a la puerta
      <IconoFlecha className="h-4 w-4" />
    </Link>
  );
}
