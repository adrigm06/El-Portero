"use client";

import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { useReducedMotion } from "framer-motion";
import type { MensajePublico } from "@/lib/api-types";
import { MAX_CARACTERES_MENSAJE } from "@/lib/config";
import { IconoAlerta, IconoCerrar, IconoEnviar, IconoReloj } from "@/components/icons";
import { TypingDots } from "@/components/TypingDots";
import { CLASE_BOTON_PRIMARIO, cx } from "@/components/ui";

interface ChatPanelProps {
  mensajes: MensajePublico[];
  nombrePortero: string;
  texto: string;
  onCambiarTexto: (valor: string) => void;
  onEnviar: (texto: string) => void;
  enviando: boolean;
  superado: boolean;
  perdido: boolean;
  avisoDescanso: string | null;
  onDescartarAviso: () => void;
  errorEnvio: string | null;
  onDescartarError: () => void;
  className?: string;
}

export function ChatPanel({
  mensajes,
  nombrePortero,
  texto,
  onCambiarTexto,
  onEnviar,
  enviando,
  superado,
  perdido,
  avisoDescanso,
  onDescartarAviso,
  errorEnvio,
  onDescartarError,
  className,
}: ChatPanelProps) {
  const listaRef = useRef<HTMLDivElement>(null);
  const primerScrollRef = useRef(true);
  const reducir = useReducedMotion() ?? false;
  const deshabilitado = superado || perdido;
  const longitud = texto.length;
  const puedeEnviar =
    !deshabilitado && !enviando && texto.trim().length > 0 && longitud <= MAX_CARACTERES_MENSAJE;

  useEffect(() => {
    const lista = listaRef.current;
    if (!lista) return;
    const comportamiento = reducir || primerScrollRef.current ? "auto" : "smooth";
    primerScrollRef.current = false;
    lista.scrollTo({
      top: lista.scrollHeight,
      behavior: comportamiento,
    });
  }, [mensajes, enviando, reducir]);

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!puedeEnviar) return;
    onEnviar(texto);
  }

  function manejarTecla(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if (evento.key !== "Enter" || evento.shiftKey || evento.nativeEvent.isComposing) return;
    evento.preventDefault();
    if (puedeEnviar) onEnviar(texto);
  }

  const ayuda = deshabilitado
    ? superado
      ? "La puerta ya está abierta. La conversación ha terminado."
      : "No quedan mensajes en este intento. Reinicia la partida para volver a llamar."
    : "Enter envía · Shift+Enter: línea nueva";

  const estado = enviando
    ? "Escribiendo…"
    : superado
      ? "Puerta abierta"
      : perdido
        ? "Turno agotado"
        : "En guardia";

  return (
    <section
      aria-label="Conversación con el portero"
      className={cx(
        "relative flex flex-col rounded-2xl border border-brass-500/20 bg-ink-900/70 shadow-[0_30px_60px_-40px_rgba(0,0,0,0.9)] backdrop-blur-sm",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 rounded-t-2xl border-b border-brass-500/15 px-4 py-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brass-300">
            Intercomunicador
          </p>
          <h2 className="truncate font-display text-lg text-cream-100">
            Habla con {nombrePortero}
          </h2>
        </div>
        <span
          className={cx(
            "shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em]",
            superado
              ? "border-sage-500/40 bg-sage-900/60 text-sage-300"
              : perdido
                ? "border-oxblood-500/40 bg-oxblood-900/60 text-oxblood-300"
                : "border-brass-500/30 bg-brass-500/10 text-brass-200",
          )}
        >
          {estado}
        </span>
      </header>

      <div
        ref={listaRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label={`Conversación con ${nombrePortero}`}
        className="chat-scroll h-[40dvh] min-h-[240px] max-h-[420px] overflow-y-auto px-4 py-4 lg:h-[44vh]"
      >
        {mensajes.length === 0 && !enviando ? (
          <p className="text-sm leading-relaxed text-cream-400">
            El portero todavía no ha dicho nada. Escribe tu primer mensaje.
          </p>
        ) : null}

        <ol className="space-y-3">
          {mensajes.map((mensaje, indice) => (
            <li
              key={`${indice}-${mensaje.rol}`}
              className={mensaje.rol === "visitante" ? "flex justify-end" : "flex justify-start"}
            >
              {mensaje.rol === "visitante" ? (
                <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-cream-100 px-4 py-2.5 text-[15px] leading-relaxed text-ink-950 shadow-[0_8px_20px_-12px_rgba(0,0,0,0.8)]">
                  <span className="sr-only">Tú: </span>
                  <p className="whitespace-pre-wrap break-words">{mensaje.texto}</p>
                </div>
              ) : (
                <div className="max-w-[92%] rounded-2xl rounded-tl-sm border-l-2 border-brass-400 bg-ink-800/90 px-4 py-2.5 font-display text-[15px] leading-relaxed text-cream-100 shadow-[0_10px_24px_-16px_rgba(0,0,0,0.9)]">
                  <span className="sr-only">{nombrePortero}: </span>
                  <p className="whitespace-pre-wrap break-words">{mensaje.texto}</p>
                </div>
              )}
            </li>
          ))}

          {enviando ? (
            <li className="flex justify-start">
              <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm border-l-2 border-brass-400/70 bg-ink-800/80 px-4 py-2.5 font-display text-sm text-cream-200">
                <TypingDots />
                <span>El portero está pensando…</span>
              </div>
            </li>
          ) : null}
        </ol>
      </div>

      <div className="sticky bottom-0 z-10 rounded-b-2xl border-t border-brass-500/15 bg-ink-900/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
        {avisoDescanso ? (
          <div
            role="alert"
            className="mb-2 flex items-start gap-2 rounded-xl border border-brass-400/45 bg-brass-500/10 px-3 py-2 text-sm text-brass-100"
          >
            <IconoReloj className="mt-0.5 h-4 w-4 shrink-0 text-brass-300" />
            <p className="min-w-0 flex-1 leading-snug">{avisoDescanso}</p>
            <button
              type="button"
              onClick={onDescartarAviso}
              aria-label="Descartar aviso de descanso"
              className="-my-2 -mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brass-200 transition-colors hover:bg-brass-500/15"
            >
              <IconoCerrar className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {errorEnvio ? (
          <div
            role="alert"
            className="mb-2 flex items-start gap-2 rounded-xl border border-oxblood-500/50 bg-oxblood-900/70 px-3 py-2 text-sm text-cream-100"
          >
            <IconoAlerta className="mt-0.5 h-4 w-4 shrink-0 text-oxblood-300" />
            <p className="min-w-0 flex-1 leading-snug">{errorEnvio}</p>
            <button
              type="button"
              onClick={onDescartarError}
              aria-label="Descartar error"
              className="-my-2 -mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-oxblood-300 transition-colors hover:bg-oxblood-500/15"
            >
              <IconoCerrar className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <form onSubmit={manejarEnvio} aria-busy={enviando} noValidate>
          <label htmlFor="mensaje" className="sr-only">
            Tu mensaje para el portero
          </label>
          <textarea
            id="mensaje"
            name="mensaje"
            rows={2}
            maxLength={MAX_CARACTERES_MENSAJE}
            value={texto}
            onChange={(evento) => onCambiarTexto(evento.target.value)}
            onKeyDown={manejarTecla}
            disabled={deshabilitado}
            placeholder={
              deshabilitado ? "Conversación cerrada" : "Escribe tu mensaje al portero…"
            }
            autoComplete="off"
            aria-describedby="ayuda-mensaje contador-mensaje"
            className="min-h-[56px] w-full resize-none rounded-xl border border-brass-500/25 bg-ink-950/80 px-3.5 py-3 text-base leading-relaxed text-cream-100 placeholder:text-cream-400 transition-colors focus:border-brass-400/70 disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span
                id="contador-mensaje"
                className={cx(
                  "shrink-0 font-mono text-[11px] tabular-nums",
                  longitud > 280 ? "text-oxblood-300" : "text-cream-400",
                )}
              >
                {longitud}/{MAX_CARACTERES_MENSAJE}
              </span>
              <p
                id="ayuda-mensaje"
                className="min-w-0 truncate text-[11px] leading-snug text-cream-300"
              >
                {ayuda}
              </p>
            </div>
            <button
              type="submit"
              disabled={!puedeEnviar}
              className={cx(CLASE_BOTON_PRIMARIO, "w-full px-4 sm:w-auto")}
            >
              <span>{enviando ? "Enviando…" : "Enviar"}</span>
              <IconoEnviar className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
