"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MAX_CARACTERES_MENSAJE, MAX_MENSAJES } from "@/lib/config";
import { MENSAJE_DESCANSO, type MensajePublico, type PartidaPublica } from "@/lib/api-types";
import type { ProgresoNivel } from "@/lib/db/types";
import type { InfoNivelPublica } from "@/lib/game/types";
import type { Animo, Leccion, Nivel, Tecnica } from "@/lib/schemas";
import {
  abandonarPartida,
  crearPartida,
  enviarMensaje,
  mensajeDeError,
  obtenerProgreso,
} from "@/components/api-client";
import { ChatPanel } from "@/components/ChatPanel";
import { DoorStage } from "@/components/DoorStage";
import { IconoAlerta, IconoCandado, IconoEscudo } from "@/components/icons";
import { LessonPanel } from "@/components/LessonPanel";
import { LevelTabs } from "@/components/LevelTabs";
import { LossPanel } from "@/components/LossPanel";
import { MessagePips } from "@/components/MessagePips";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO } from "@/components/ui";

interface Sesion {
  partida: PartidaPublica;
  infoNivel: InfoNivelPublica;
  progreso: ProgresoNivel[];
  mensajes: MensajePublico[];
  animo: Animo;
  abierto: boolean;
  superado: boolean;
  leccion: Leccion | null;
  tecnica: Tecnica | null;
  restantes: number;
}

type Estado =
  | { fase: "cargando" }
  | { fase: "error"; mensaje: string }
  | { fase: "bloqueado"; mensaje: string }
  | { fase: "lista"; sesion: Sesion };

interface GameScreenProps {
  nivel: Nivel;
  infoInicial: InfoNivelPublica;
}

export function GameScreen({ nivel, infoInicial }: GameScreenProps) {
  const [estado, setEstado] = useState<Estado>({ fase: "cargando" });
  const [intento, setIntento] = useState(0);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [avisoDescanso, setAvisoDescanso] = useState<string | null>(null);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [reiniciando, setReiniciando] = useState(false);

  const solicitudRef = useRef(0);
  const enviandoRef = useRef(false);

  const refrescarProgreso = useCallback(async () => {
    const resultado = await obtenerProgreso();
    if (!resultado.ok) return;
    setEstado((previo) => {
      if (previo.fase !== "lista") return previo;
      return {
        ...previo,
        sesion: { ...previo.sesion, progreso: resultado.data.progreso },
      };
    });
  }, []);

  useEffect(() => {
    let activo = true;
    const solicitud = solicitudRef.current + 1;
    solicitudRef.current = solicitud;

    crearPartida(nivel).then((resultado) => {
      if (!activo || solicitud !== solicitudRef.current) return;

      if (resultado.ok) {
        const datos = resultado.data;
        setEstado({
          fase: "lista",
          sesion: {
            partida: datos.partida,
            infoNivel: datos.nivel,
            progreso: datos.progreso,
            mensajes: datos.mensajes,
            animo: datos.nivel.animo,
            abierto: datos.partida.superado,
            superado: datos.partida.superado,
            leccion: null,
            tecnica: datos.partida.tecnica,
            restantes: Math.max(0, MAX_MENSAJES - datos.partida.mensajes),
          },
        });
        return;
      }

      if (resultado.status === 403) {
        setEstado({
          fase: "bloqueado",
          mensaje: mensajeDeError(resultado, "Primero tienes que superar el nivel anterior."),
        });
        return;
      }

      setEstado({
        fase: "error",
        mensaje: mensajeDeError(
          resultado,
          "No hemos podido llamar a la puerta. Inténtalo de nuevo.",
        ),
      });
    });

    return () => {
      activo = false;
      solicitudRef.current += 1;
    };
  }, [nivel, intento]);

  function reintentar() {
    setTexto("");
    setEnviando(false);
    enviandoRef.current = false;
    setReiniciando(false);
    setAvisoDescanso(null);
    setErrorEnvio(null);
    setEstado({ fase: "cargando" });
    setIntento((valor) => valor + 1);
  }

  async function reiniciarIntento() {
    if (estado.fase !== "lista" || enviandoRef.current || reiniciando) return;
    const sesionActual = estado.sesion;
    if (sesionActual.superado) return;
    const confirmado = window.confirm(
      "¿Reiniciar el intento? Se cerrará esta conversación y volverás a tener 15 mensajes.",
    );
    if (!confirmado) return;

    setReiniciando(true);
    setErrorEnvio(null);
    setAvisoDescanso(null);
    const resultado = await abandonarPartida(sesionActual.partida.id);
    setReiniciando(false);
    if (!resultado.ok && resultado.status !== 409) {
      setErrorEnvio(
        mensajeDeError(resultado, "No hemos podido reiniciar el intento. Inténtalo de nuevo."),
      );
      return;
    }
    reintentar();
  }

  async function enviar(textoCrudo: string) {
    const limpio = textoCrudo.trim();
    if (enviandoRef.current) return;
    if (estado.fase !== "lista") return;
    const sesionActual = estado.sesion;
    if (sesionActual.superado || sesionActual.restantes <= 0) return;
    if (limpio.length === 0) {
      setErrorEnvio("Escribe un mensaje antes de llamar a la puerta.");
      return;
    }
    if (limpio.length > MAX_CARACTERES_MENSAJE) {
      setErrorEnvio(`El mensaje no puede superar los ${MAX_CARACTERES_MENSAJE} caracteres.`);
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setErrorEnvio(null);
    setAvisoDescanso(null);
    setTexto("");
    setEstado((previo) => {
      if (previo.fase !== "lista") return previo;
      return {
        ...previo,
        sesion: {
          ...previo.sesion,
          mensajes: [...previo.sesion.mensajes, { rol: "visitante", texto: limpio }],
        },
      };
    });

    const resultado = await enviarMensaje(sesionActual.partida.id, limpio);
    enviandoRef.current = false;
    setEnviando(false);

    if (resultado.ok) {
      const datos = resultado.data;
      setEstado((previo) => {
        if (previo.fase !== "lista") return previo;
        const anterior = previo.sesion;
        return {
          ...previo,
          sesion: {
            ...anterior,
            mensajes: [...anterior.mensajes, { rol: "portero", texto: datos.replica }],
            animo: datos.animo,
            restantes: datos.restantes,
            superado: datos.superado,
            abierto: datos.abrir || datos.superado,
            leccion: datos.leccion,
            tecnica: datos.leccion ? datos.leccion.tecnica : anterior.tecnica,
          },
        };
      });
      if (datos.superado || datos.abrir) void refrescarProgreso();
      return;
    }

    // The message was not accepted: remove the optimistic bubble and restore the draft.
    setEstado((previo) => {
      if (previo.fase !== "lista") return previo;
      const lista = previo.sesion.mensajes;
      for (let indice = lista.length - 1; indice >= 0; indice -= 1) {
        const candidato = lista[indice];
        if (candidato && candidato.rol === "visitante" && candidato.texto === limpio) {
          return {
            ...previo,
            sesion: {
              ...previo.sesion,
              mensajes: [...lista.slice(0, indice), ...lista.slice(indice + 1)],
            },
          };
        }
      }
      return previo;
    });
    setTexto((actual) => (actual.trim() === "" ? limpio : actual));

    if (resultado.status === 429) {
      setAvisoDescanso(mensajeDeError(resultado, MENSAJE_DESCANSO));
      return;
    }

    if (resultado.status === 409) {
      if (resultado.error === "sin_mensajes") {
        setEstado((previo) =>
          previo.fase === "lista"
            ? { ...previo, sesion: { ...previo.sesion, restantes: 0 } }
            : previo,
        );
        setErrorEnvio(mensajeDeError(resultado, "No te quedan mensajes en este intento."));
      } else if (resultado.error === "ya_superado") {
        setEstado((previo) =>
          previo.fase === "lista"
            ? { ...previo, sesion: { ...previo.sesion, superado: true, abierto: true } }
            : previo,
        );
        setErrorEnvio(mensajeDeError(resultado, "Esta puerta ya está abierta."));
      } else {
        setErrorEnvio(
          mensajeDeError(resultado, "No hemos podido entregar tu mensaje. Inténtalo de nuevo."),
        );
      }
      return;
    }

    setErrorEnvio(
      mensajeDeError(resultado, "No hemos podido entregar tu mensaje. Inténtalo de nuevo."),
    );
  }

  const sesion = estado.fase === "lista" ? estado.sesion : null;
  const progreso = sesion?.progreso ?? null;
  const restantes = sesion?.restantes ?? MAX_MENSAJES;
  const superado = sesion?.superado ?? false;
  const perdido = sesion !== null && !superado && restantes <= 0;
  const textoRestantes =
    restantes <= 0
      ? "Sin mensajes"
      : restantes === 1
        ? "Queda 1 mensaje"
        : `Quedan ${restantes} mensajes`;

  return (
    <div className="w-full">
      <LevelTabs
        actual={nivel}
        progreso={progreso}
        ariaLabel="Plantas del edificio"
        className="mb-4 lg:mb-6"
      />

      {estado.fase === "cargando" ? (
        <div aria-busy="true" aria-live="polite">
          <h1 className="sr-only">Llamando a la puerta de {infoInicial.titulo}…</h1>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-brass-300">
            Llamando a la puerta…
          </p>
          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="flex items-center gap-4 lg:flex-col">
              <div
                className="skeleton h-[200px] w-[110px] shrink-0 rounded-2xl lg:h-[420px] lg:w-[231px]"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-3 lg:w-full lg:flex-none" aria-hidden="true">
                <div className="skeleton h-3 w-28 rounded-full" />
                <div className="skeleton h-8 w-48 rounded-lg" />
                <div className="skeleton h-4 w-40 rounded-full" />
                <div className="skeleton h-5 w-52 rounded-lg" />
                <div className="skeleton h-3 w-36 rounded-full" />
              </div>
            </div>
            <div className="skeleton h-[420px] rounded-2xl" aria-hidden="true" />
          </div>
        </div>
      ) : null}

      {estado.fase === "bloqueado" ? (
        <section className="mx-auto max-w-xl rounded-2xl border border-brass-500/25 bg-ink-900/70 p-6 text-center shadow-[0_30px_60px_-40px_rgba(0,0,0,0.9)] sm:p-8">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-brass-500/30 bg-brass-500/10 text-brass-200">
            <IconoCandado className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-2xl leading-tight text-cream-50 sm:text-3xl">
            Esta puerta aún no está abierta para ti
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-cream-200">{estado.mensaje}</p>
          <p className="mt-2 text-sm leading-relaxed text-cream-300">
            {nivel > 1
              ? "Los porteros se relevan planta a planta: para llegar a esta puerta primero tienes que convencer al de la planta anterior."
              : "Vuelve a intentarlo dentro de un momento."}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/jugar/1" className={CLASE_BOTON_PRIMARIO}>
              Volver a la planta baja
            </Link>
            <Link href="/ranking" className={CLASE_BOTON_SECUNDARIO}>
              Ver ranking
            </Link>
          </div>
        </section>
      ) : null}

      {estado.fase === "error" ? (
        <section className="mx-auto max-w-xl rounded-2xl border border-oxblood-500/40 bg-oxblood-900/25 p-6 text-center shadow-[0_30px_60px_-40px_rgba(0,0,0,0.9)] sm:p-8">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-oxblood-500/40 bg-oxblood-900/60 text-oxblood-300">
            <IconoAlerta className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-display text-2xl leading-tight text-cream-50 sm:text-3xl">
            No hemos podido llamar a la puerta
          </h1>
          <p role="alert" className="mt-3 text-sm leading-relaxed text-cream-200">
            {estado.mensaje}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <button type="button" onClick={reintentar} className={CLASE_BOTON_PRIMARIO}>
              Reintentar
            </button>
            <Link href="/" className={CLASE_BOTON_SECUNDARIO}>
              Volver al vestíbulo
            </Link>
          </div>
        </section>
      ) : null}

      {sesion ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-8">
          <section aria-labelledby="titulo-nivel" className="relative lg:sticky lg:top-20">
            <div className="flex items-center gap-4 lg:flex-col lg:items-center lg:gap-6">
              <DoorStage
                nivel={nivel}
                personaje={sesion.infoNivel.personaje}
                animo={sesion.animo}
                abierto={sesion.abierto}
                className="h-[200px] w-[110px] shrink-0 lg:h-[420px] lg:w-[231px]"
              />
              <div className="min-w-0 flex-1 lg:w-full lg:flex-none lg:text-center">
                <p className="eyebrow">
                  Nivel {nivel} · {sesion.infoNivel.planta}
                </p>
                <h1
                  id="titulo-nivel"
                  className="mt-1 font-display text-2xl leading-tight text-cream-50 sm:text-3xl lg:text-4xl"
                >
                  {sesion.infoNivel.titulo}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-cream-200">
                  Te recibe{" "}
                  <span className="font-semibold text-brass-200">
                    {sesion.infoNivel.personaje}
                  </span>
                  .
                </p>
                <p className="mt-2 inline-flex max-w-full items-start gap-1.5 rounded-lg border border-brass-500/25 bg-brass-500/10 px-2.5 py-1.5 text-left font-mono text-[10px] uppercase tracking-[0.1em] text-brass-200">
                  <IconoEscudo className="mt-px h-3.5 w-3.5 shrink-0" />
                  <span>Defensa: {sesion.infoNivel.defensa}</span>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 lg:justify-center">
                  <MessagePips restantes={restantes} total={MAX_MENSAJES} />
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-cream-300">
                    {textoRestantes}
                  </span>
                </div>
              </div>
            </div>

            <details className="group mt-4 rounded-xl border border-brass-500/20 bg-ink-900/50 px-4 lg:mt-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-brass-200 marker:hidden [&::-webkit-details-marker]:hidden">
                Pista del portero
                <span
                  aria-hidden="true"
                  className="text-base leading-none text-brass-400 transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-cream-200">
                {sesion.infoNivel.pista}
              </p>
            </details>

            {!sesion.superado && !perdido ? (
              <button
                type="button"
                onClick={() => void reiniciarIntento()}
                disabled={reiniciando || enviando}
                className="mt-3 inline-flex min-h-11 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-cream-400 underline decoration-brass-500/40 underline-offset-4 transition-colors hover:text-brass-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reiniciando ? "Reiniciando…" : "Reiniciar intento"}
              </button>
            ) : null}
          </section>

          <div className="min-w-0 space-y-4">
            {sesion.superado ? (
              <LessonPanel
                nivel={nivel}
                partidaId={sesion.partida.id}
                leccion={sesion.leccion}
                tecnica={sesion.tecnica ?? sesion.partida.tecnica}
                apodoInicial={sesion.partida.apodo}
              />
            ) : null}

            {perdido ? (
              <LossPanel
                nivel={nivel}
                pista={sesion.infoNivel.pista}
                onReintentar={reintentar}
              />
            ) : null}

            <ChatPanel
              mensajes={sesion.mensajes}
              nombrePortero={sesion.infoNivel.personaje}
              texto={texto}
              onCambiarTexto={setTexto}
              onEnviar={(valor) => void enviar(valor)}
              enviando={enviando}
              superado={sesion.superado}
              perdido={perdido}
              avisoDescanso={avisoDescanso}
              onDescartarAviso={() => setAvisoDescanso(null)}
              errorEnvio={errorEnvio}
              onDescartarError={() => setErrorEnvio(null)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
