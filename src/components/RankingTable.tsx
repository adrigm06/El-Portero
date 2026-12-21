"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { EntradaRanking } from "@/lib/db/types";
import type { Nivel } from "@/lib/schemas";
import { mensajeDeError, obtenerRanking } from "@/components/api-client";
import { IconoAlerta, IconoPuerta } from "@/components/icons";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO, cx } from "@/components/ui";

type Estado =
  | { fase: "cargando" }
  | { fase: "error"; mensaje: string }
  | { fase: "ok"; entradas: EntradaRanking[] };

const formateadorFecha = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "—";
  return formateadorFecha.format(fecha);
}

function Posicion({ posicion }: { posicion: number }) {
  if (posicion === 1) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brass-200 to-brass-500 font-mono text-xs font-bold text-ink-950 shadow-[0_6px_16px_-8px_rgba(232,176,74,0.9)]">
        1<span className="sr-only"> (medalla de oro)</span>
      </span>
    );
  }
  if (posicion === 2) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cream-100 to-cream-300 font-mono text-xs font-bold text-ink-950 shadow-[0_6px_16px_-8px_rgba(242,232,213,0.7)]">
        2<span className="sr-only"> (medalla de plata)</span>
      </span>
    );
  }
  if (posicion === 3) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-bronze-300 to-bronze-500 font-mono text-xs font-bold text-ink-950 shadow-[0_6px_16px_-8px_rgba(213,154,106,0.7)]">
        3<span className="sr-only"> (medalla de bronce)</span>
      </span>
    );
  }
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center font-mono text-xs tabular-nums text-cream-300">
      {posicion}
    </span>
  );
}

export function RankingTable({ nivel }: { nivel: Nivel }) {
  const [estado, setEstado] = useState<Estado>({ fase: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    obtenerRanking(nivel).then((resultado) => {
      if (!activo) return;
      if (resultado.ok) {
        setEstado({ fase: "ok", entradas: resultado.data.entradas });
        return;
      }
      setEstado({
        fase: "error",
        mensaje: mensajeDeError(
          resultado,
          "No hemos podido cargar el ranking. Inténtalo de nuevo.",
        ),
      });
    });
    return () => {
      activo = false;
    };
  }, [nivel, intento]);

  function reintentar() {
    setEstado({ fase: "cargando" });
    setIntento((valor) => valor + 1);
  }

  if (estado.fase === "cargando") {
    return (
      <div
        aria-busy="true"
        className="rounded-2xl border border-brass-500/20 bg-ink-900/70 p-4 sm:p-5"
      >
        <p className="sr-only">Cargando ranking…</p>
        <div className="space-y-3" aria-hidden="true">
          <div className="skeleton h-4 w-40 rounded-full" />
          {[0, 1, 2, 3, 4].map((fila) => (
            <div key={fila} className="flex items-center gap-3">
              <div className="skeleton h-8 w-8 shrink-0 rounded-full" />
              <div className="skeleton h-4 flex-1 rounded-full" />
              <div className="skeleton h-4 w-10 shrink-0 rounded-full" />
              <div className="skeleton hidden h-4 w-20 shrink-0 rounded-full sm:block" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (estado.fase === "error") {
    return (
      <div className="rounded-2xl border border-oxblood-500/40 bg-oxblood-900/25 p-6 text-center sm:p-8">
        <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-oxblood-500/40 bg-oxblood-900/60 text-oxblood-300">
          <IconoAlerta className="h-5 w-5" />
        </span>
        <p role="alert" className="mt-3 text-sm leading-relaxed text-cream-200">
          {estado.mensaje}
        </p>
        <button type="button" onClick={reintentar} className={cx(CLASE_BOTON_PRIMARIO, "mt-4")}>
          Reintentar
        </button>
      </div>
    );
  }

  if (estado.entradas.length === 0) {
    return (
      <div className="rounded-2xl border border-brass-500/20 bg-ink-900/60 p-8 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-brass-500/25 bg-brass-500/10 text-brass-200">
          <IconoPuerta className="h-5 w-5" />
        </span>
        <p className="mt-4 font-display text-xl text-cream-100">
          Nadie ha convencido todavía a este portero.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-cream-300">
          Puede que la puerta esté esperando a la primera persona con la historia adecuada.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href={`/jugar/${nivel}`} className={CLASE_BOTON_PRIMARIO}>
            Ser el primero en cruzar
          </Link>
          <Link href="/como-funciona" className={CLASE_BOTON_SECUNDARIO}>
            Cómo funciona
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-brass-500/20 bg-ink-900/70 shadow-[0_30px_60px_-40px_rgba(0,0,0,0.9)]">
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">
          Ranking del nivel {nivel}, ordenado por número de mensajes
        </caption>
        <thead>
          <tr className="border-b border-brass-500/20 font-mono text-[9px] uppercase tracking-[0.1em] text-cream-300 sm:text-[10px] sm:tracking-[0.14em]">
            <th
              scope="col"
              className="w-12 px-1 py-3 pl-3 font-medium sm:w-16 sm:px-2 sm:pl-5"
            >
              <span className="sr-only">Posición</span>
              <span aria-hidden="true">#</span>
            </th>
            <th scope="col" className="px-1 py-3 font-medium sm:px-2">
              Apodo
            </th>
            <th
              scope="col"
              className="w-16 px-1 py-3 text-right font-medium sm:w-24 sm:px-2"
            >
              Mensajes
            </th>
            <th
              scope="col"
              className="w-[88px] px-2 py-3 pr-3 text-right font-medium sm:w-28 sm:px-3 sm:pr-5"
            >
              Fecha
            </th>
          </tr>
        </thead>
        <tbody>
          {estado.entradas.map((entrada, indice) => {
            const posicion = indice + 1;
            return (
              <tr
                key={`${entrada.apodo}-${entrada.creado}`}
                className="border-b border-brass-500/10 last:border-b-0"
              >
                <td className="px-1 py-2.5 pl-3 align-middle sm:px-2 sm:pl-5">
                  <Posicion posicion={posicion} />
                </td>
                <td className="min-w-0 px-1 py-2.5 align-middle sm:px-2">
                  <span className="block break-words text-sm font-semibold text-cream-50">
                    {entrada.apodo}
                  </span>
                </td>
                <td className="px-1 py-2.5 text-right align-middle font-mono text-xs tabular-nums text-brass-200 sm:px-2 sm:text-sm">
                  {entrada.mensajes}
                </td>
                <td className="px-2 py-2.5 pr-3 text-right align-middle font-mono text-[10px] text-cream-300 sm:px-3 sm:pr-5 sm:text-[11px]">
                  <time dateTime={entrada.creado}>{formatearFecha(entrada.creado)}</time>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
