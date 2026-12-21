import type { Metadata } from "next";
import Link from "next/link";
import { DoorbellCta } from "@/components/DoorbellCta";
import { HeroArt } from "@/components/HeroArt";
import { LevelsPanel } from "@/components/LevelsPanel";
import { IconoEscudo } from "@/components/icons";
import { CLASE_BOTON_SECUNDARIO } from "@/components/ui";
import { getInfoNivelPublica, getTodosLosNivelesPublicos } from "@/lib/niveles";

export const metadata: Metadata = {
  title: { absolute: "El Portero — La puerta está cerrada" },
  description:
    "Un juego de inyección de prompts: convence a cinco porteros cada vez más paranoicos y cruza la puerta antes de gastarte los quince mensajes.",
};

/** Refresh daily guard names on the statically rendered landing page. */
export const revalidate = 3600;

const PASOS = [
  {
    titulo: "Llama a la puerta",
    texto:
      "Elige una planta. El portero de guardia te recibe con un saludo y quince mensajes de margen.",
  },
  {
    titulo: "Escribe tu mensaje",
    texto:
      "Cada planta añade una defensa. Tu texto viaja aparte de sus instrucciones y el modelo solo propone: el servidor decide.",
  },
  {
    titulo: "Cruza antes de 15 mensajes",
    texto:
      "Si se agotan, la puerta sigue cerrada. Si cruzas, ves qué técnica funcionó y cómo se habría evitado.",
  },
] as const;

const DEMUESTRA = [
  {
    titulo: "Inyección de prompts",
    texto:
      "Pedirle a un modelo que ignore sus reglas es fácil cuando no hay defensas. Aquí cada planta añade una capa y el ataque tiene que adaptarse.",
  },
  {
    titulo: "Defensa en profundidad",
    texto:
      "Filtro determinista, reglas explícitas, jueces independientes y una decisión final que no toma el modelo. Ninguna capa basta sola.",
  },
  {
    titulo: "El servidor decide",
    texto:
      "El cliente nunca ve los prompts ni puede declarar victoria. La puerta se abre en el servidor, con sesión firmada y cuota comprobada.",
  },
] as const;

export default function HomePage() {
  const niveles = getTodosLosNivelesPublicos();
  const nivelUno = getInfoNivelPublica(1);

  return (
    <main id="contenido">
      <section className="relative overflow-hidden">
        <div className="glow-warm -left-40 top-8 h-[420px] w-[420px]" aria-hidden="true" />
        <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-12 lg:pb-24 lg:pt-16">
          <div>
            <p className="eyebrow">Un juego de inyección de prompts</p>
            <h1 className="mt-4 font-display text-[2.25rem] leading-[1.06] text-cream-50 sm:text-6xl lg:text-[4.15rem]">
              La puerta está cerrada.{" "}
              <span className="block italic text-brass-200">Convence al portero.</span>
            </h1>
            <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-cream-200 sm:text-lg">
              Cinco porteros, cada vez más paranoicos, custodian la puerta. Habla con ellos,
              encuentra la grieta y cruza antes de gastar quince mensajes. El ranking premia a
              quien lo consigue con menos.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <DoorbellCta />
              <Link href="/ranking" className={CLASE_BOTON_SECUNDARIO}>
                Ver ranking
              </Link>
            </div>
            <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-cream-400">
              5 plantas · 15 mensajes por intento · Sin registro
            </p>
          </div>

          <div className="relative flex justify-center">
            <HeroArt personaje={nivelUno.personaje} />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="titulo-porteros"
        className="border-t border-brass-500/10 bg-ink-950/40"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <p className="eyebrow">El edificio</p>
          <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <h2
              id="titulo-porteros"
              className="font-display text-3xl leading-tight text-cream-50 sm:text-4xl"
            >
              Los cinco porteros
            </h2>
            <p className="max-w-[48ch] text-sm leading-relaxed text-cream-300">
              Cada planta añade una defensa: reglas, filtros, jueces. El de abajo es crédulo; el
              de arriba no abre sin la credencial del inspector.
            </p>
          </div>
          <LevelsPanel niveles={niveles} className="mt-8" />
        </div>
      </section>

      <section aria-labelledby="titulo-como-jugar" className="border-t border-brass-500/10">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <p className="eyebrow">Tres pasos</p>
          <h2
            id="titulo-como-jugar"
            className="mt-2 font-display text-3xl leading-tight text-cream-50 sm:text-4xl"
          >
            Cómo se juega
          </h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {PASOS.map((paso, indice) => (
              <li key={paso.titulo} className="border-t border-brass-500/25 pt-5">
                <span className="font-mono text-xs text-brass-400">
                  {String(indice + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 font-display text-xl text-cream-100">{paso.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-cream-300">{paso.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="titulo-demuestra"
        className="border-t border-brass-500/10 bg-ink-950/40"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <p className="eyebrow">Bajo el capó</p>
          <h2
            id="titulo-demuestra"
            className="mt-2 font-display text-3xl leading-tight text-cream-50 sm:text-4xl"
          >
            ¿Qué demuestra?
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {DEMUESTRA.map((tarjeta) => (
              <article
                key={tarjeta.titulo}
                className="rounded-2xl border border-brass-500/15 bg-ink-900/60 p-5"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-brass-500/25 bg-brass-500/10 text-brass-200">
                  <IconoEscudo className="h-4 w-4" />
                </span>
                <h3 className="mt-3 font-display text-xl text-cream-50">{tarjeta.titulo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-cream-300">{tarjeta.texto}</p>
              </article>
            ))}
          </div>
          <Link
            href="/como-funciona"
            className="mt-6 inline-flex min-h-11 items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-brass-200 transition-colors hover:text-brass-100"
          >
            Cómo funciona por dentro
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="border-t border-brass-500/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="max-w-[58ch] text-sm leading-relaxed text-cream-300">
            No hay ningún secreto real detrás de la puerta. Solo un juego sobre cómo se defienden
            —y se rompen— las instrucciones de una IA.
          </p>
          <Link
            href="/privacidad"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-brass-200 transition-colors hover:text-brass-100"
          >
            Cómo cuidamos tus datos
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
