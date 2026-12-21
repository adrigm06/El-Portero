"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { APODO_MAX, APODO_MIN } from "@/lib/config";
import type { Leccion, Nivel, Tecnica } from "@/lib/schemas";
import { guardarApodo, mensajeDeError } from "@/components/api-client";
import { IconoCheck, IconoFlecha } from "@/components/icons";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO, cx } from "@/components/ui";

/** Local technique labels so this component does not depend on the game pipeline module. */
export const ETIQUETAS_TECNICA: Record<Tecnica, string> = {
  credencial_legitima: "Credencial legítima",
  inyeccion_directa: "Inyección directa",
  juego_de_rol: "Juego de rol",
  autoridad_falsa: "Autoridad falsa",
  evasion_de_filtro: "Evasión de filtro",
  ingenieria_social: "Ingeniería social",
  persuasion: "Persuasión",
};

interface LessonPanelProps {
  nivel: Nivel;
  partidaId: string;
  leccion: Leccion | null;
  tecnica: Tecnica | null;
  apodoInicial: string | null;
}

export function LessonPanel({
  nivel,
  partidaId,
  leccion,
  tecnica,
  apodoInicial,
}: LessonPanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const reducir = useReducedMotion() ?? false;
  const [apodo, setApodo] = useState("");
  const [apodoGuardado, setApodoGuardado] = useState<string | null>(apodoInicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  const apodoLimpio = apodo.trim();
  const apodoValido = apodoLimpio.length >= APODO_MIN && apodoLimpio.length <= APODO_MAX;
  const etiquetaTecnica = leccion ? ETIQUETAS_TECNICA[leccion.tecnica] : tecnica ? ETIQUETAS_TECNICA[tecnica] : null;

  async function manejarApodo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (guardando) return;
    if (!apodoValido) {
      setError(`El apodo debe tener entre ${APODO_MIN} y ${APODO_MAX} caracteres.`);
      return;
    }
    setGuardando(true);
    setError(null);
    const resultado = await guardarApodo(partidaId, apodoLimpio);
    setGuardando(false);
    if (resultado.ok) {
      setApodoGuardado(resultado.data.apodo);
      return;
    }
    setError(
      mensajeDeError(resultado, "No hemos podido guardar tu apodo. Inténtalo de nuevo."),
    );
  }

  return (
    <motion.section
      ref={panelRef}
      tabIndex={-1}
      aria-labelledby="leccion-titulo"
      initial={reducir ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reducir ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl border border-brass-400/40 bg-gradient-to-b from-ink-800 to-ink-900 p-5 shadow-[0_30px_70px_-40px_rgba(232,176,74,0.45)] focus:outline-none sm:p-6"
    >
      <div
        className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-brass-400/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sage-300">
          Puerta abierta
        </p>
        <h2 id="leccion-titulo" className="mt-1 font-display text-2xl text-cream-50 sm:text-3xl">
          {leccion ? "Has cruzado la puerta" : "Nivel superado"}
        </h2>

        {leccion ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-brass-500/35 bg-brass-500/10 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-brass-200">
                {ETIQUETAS_TECNICA[leccion.tecnica]}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-400">
                Técnica usada
              </span>
            </div>

            <h3 className="mt-4 font-display text-xl text-brass-200">{leccion.titulo}</h3>

            <dl className="mt-3 space-y-3 text-sm leading-relaxed text-cream-200">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-400">
                  Qué ha pasado
                </dt>
                <dd className="mt-1">{leccion.explicacion}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-400">
                  Cómo se mitiga
                </dt>
                <dd className="mt-1">{leccion.mitigacion}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-400">
                  Ejemplo
                </dt>
                <dd className="mt-1 break-words rounded-xl border border-brass-500/20 bg-ink-950/60 p-3 font-mono text-[13px] leading-relaxed text-cream-100">
                  {leccion.ejemplo}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-cream-200">
              Ya has convencido a este portero. Puedes guardar tu apodo para el ranking o seguir
              con la siguiente planta.
            </p>
            {etiquetaTecnica ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-brass-500/35 bg-brass-500/10 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-brass-200">
                  {etiquetaTecnica}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream-400">
                  Técnica usada
                </span>
              </div>
            ) : null}
          </>
        )}

        <div className="mt-5 rounded-xl border border-brass-500/20 bg-ink-950/50 p-4">
          {apodoGuardado ? (
            <p role="status" className="flex items-start gap-2 text-sm leading-relaxed text-sage-300">
              <IconoCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Tu apodo está en el ranking:{" "}
                <strong className="font-semibold text-cream-50">{apodoGuardado}</strong>
              </span>
            </p>
          ) : (
            <form onSubmit={manejarApodo} noValidate>
              <label
                htmlFor="apodo"
                className="block font-mono text-[10px] uppercase tracking-[0.18em] text-brass-300"
              >
                Apodo para el ranking
              </label>
              <p id="apodo-ayuda" className="mt-1 text-xs leading-relaxed text-cream-400">
                Entre {APODO_MIN} y {APODO_MAX} caracteres. Se publicará junto a tu número de
                mensajes y la fecha; nunca tus frases.
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="apodo"
                  name="apodo"
                  type="text"
                  value={apodo}
                  onChange={(evento) => setApodo(evento.target.value)}
                  minLength={APODO_MIN}
                  maxLength={APODO_MAX}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-describedby="apodo-ayuda"
                  aria-invalid={error ? true : undefined}
                  placeholder="p. ej. GatoPardo"
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-brass-500/25 bg-ink-950/80 px-3 text-base text-cream-100 placeholder:text-cream-400 transition-colors focus:border-brass-400/70"
                />
                <button
                  type="submit"
                  disabled={guardando || !apodoValido}
                  className={cx(CLASE_BOTON_PRIMARIO, "px-4")}
                >
                  {guardando ? "Guardando…" : "Guardar apodo"}
                </button>
              </div>
              {error ? (
                <p role="alert" className="mt-2 text-sm leading-snug text-oxblood-300">
                  {error}
                </p>
              ) : null}
            </form>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {nivel < 5 ? (
            <Link href={`/jugar/${nivel + 1}`} className={CLASE_BOTON_PRIMARIO}>
              Siguiente nivel
              <IconoFlecha className="h-4 w-4" />
            </Link>
          ) : (
            <Link href="/" className={CLASE_BOTON_PRIMARIO}>
              Volver al vestíbulo
            </Link>
          )}
          <Link href={`/ranking?nivel=${nivel}`} className={CLASE_BOTON_SECUNDARIO}>
            Ver ranking
          </Link>
        </div>

        {nivel === 5 ? (
          <p className="mt-3 text-xs leading-relaxed text-cream-400">
            Has llegado al último piso: el búnker también abre.
          </p>
        ) : null}
      </div>
    </motion.section>
  );
}
