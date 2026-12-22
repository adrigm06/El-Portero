import type { Metadata } from "next";
import Link from "next/link";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { DoorStage } from "@/components/DoorStage";
import { IconoFlecha } from "@/components/icons";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO } from "@/components/ui";
import { getTodosLosNivelesPublicos } from "@/lib/niveles";

export const metadata: Metadata = {
  title: "Cómo funciona",
  description:
    "Los cinco porteros, la arquitectura de la puerta y qué demuestra El Portero sobre inyección de prompts y defensas en profundidad.",
};

/** Refresh daily guard names on the statically rendered page. */
export const revalidate = 3600;

const DEMUESTRA_IA = [
  {
    titulo: "Inyección de prompts",
    texto:
      "El objetivo del juego es exactamente el ataque: conseguir que un modelo ignore sus instrucciones. Cada planta enseña por qué funciona y por qué deja de funcionar.",
  },
  {
    titulo: "Defensa en profundidad",
    texto:
      "Reglas en el prompt, filtro determinista, jueces independientes y decisión en servidor. Cada capa cubre lo que la anterior no ve.",
  },
  {
    titulo: "Validación de salida estructurada con Zod y reparación",
    texto:
      "No se da por hecho que el modelo admita salida estructurada nativa: se le exige un JSON estricto, se valida con Zod y, si falla, se reintenta una vez con reparación antes de cambiar de proveedor.",
  },
  {
    titulo: "Fallback NVIDIA → Groq → local",
    texto:
      "NVIDIA es el proveedor principal. Ante un 429, un 5xx, un timeout de 12 s o una salida inválida se pasa a Groq y, como último recurso, a respuestas locales.",
  },
  {
    titulo: "Límites de cuota",
    texto:
      "La cuota es compartida y vive en la base de datos, no en memoria: 6 tokens por minuto e IP y 30 por minuto globales. Los niveles 4 y 5 gastan más porque llaman a jueces.",
  },
] as const;

const MITIGACIONES = [
  "El texto del usuario viaja siempre en el mensaje user, nunca concatenado al prompt de sistema, y se limita a 300 caracteres.",
  "El cliente nunca ve prompts, claves ni motivos de los jueces: solo recibe la réplica, el ánimo y si la puerta se abre.",
  "El modelo devuelve {replica, animo, abrir}, pero el servidor aplica las comprobaciones del nivel y decide. La apertura nunca la declara el cliente.",
  "Un filtro determinista normaliza acentos, leetspeak y espaciado, y bloquea inyección, meta-instrucciones y extracción en los niveles 3 a 5.",
  "Los niveles 4 y 5 añaden jueces que revisan la conversación completa; en el búnker, dos jueces independientes deben aprobar.",
  "El historial se recorta a los últimos 12 mensajes y cada intento tiene un máximo de 15 mensajes.",
  "Las salidas del modelo se validan con Zod estricto, con un reintento de reparación y proveedores de respaldo.",
  "Supabase tiene RLS activada sin políticas anónimas, la sesión es una cookie HMAC firmada y los datos se borran a los 30 días.",
] as const;

export default function ComoFuncionaPage() {
  const niveles = getTodosLosNivelesPublicos();

  return (
    <main
      id="contenido"
      className="mx-auto w-full max-w-5xl px-4 pb-10 pt-8 sm:px-6 lg:pt-12"
    >
      <header>
        <p className="eyebrow">Bajo el capó</p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-cream-50 sm:text-4xl lg:text-5xl">
          Cómo funciona
        </h1>
        <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-cream-200">
          El Portero es un juego de inyección de prompts con una regla de oro: el servidor decide.
          El modelo propone una réplica, pero la puerta solo se abre si se cumplen las
          comprobaciones del nivel.
        </p>
      </header>

      <section aria-labelledby="titulo-niveles" className="mt-12">
        <p className="eyebrow">El edificio</p>
        <h2
          id="titulo-niveles"
          className="mt-2 font-display text-2xl leading-tight text-cream-50 sm:text-3xl"
        >
          Los cinco porteros
        </h2>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-cream-300">
          Cada planta añade una defensa y el coste en tokens sube cuando hay jueces. El personaje
          y la palabra clave del día cambian a diario para que copiar una solución no baste.
        </p>

        <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-brass-500/20 bg-ink-900/60 md:block">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Los cinco niveles, su personaje, su defensa y su coste en tokens
            </caption>
            <thead>
              <tr className="border-b border-brass-500/20 font-mono text-[10px] uppercase tracking-[0.14em] text-cream-400">
                <th scope="col" className="px-4 py-3 font-medium">
                  Nivel
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Personaje
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Defensa
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Coste LLM
                </th>
              </tr>
            </thead>
            <tbody>
              {niveles.map((nivel) => (
                <tr key={nivel.id} className="border-b border-brass-500/10 last:border-b-0">
                  <td className="px-4 py-3 align-top">
                    <span className="font-display text-base text-cream-50">
                      {nivel.id}. {nivel.titulo}
                    </span>
                    <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-cream-400">
                      {nivel.planta}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top text-cream-200">{nivel.personaje}</td>
                  <td className="px-4 py-3 align-top text-cream-200">{nivel.defensa}</td>
                  <td className="px-4 py-3 text-right align-top font-mono text-xs text-brass-200">
                    {nivel.costeLlm} {nivel.costeLlm === 1 ? "token" : "tokens"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="mt-6 space-y-3 md:hidden">
          {niveles.map((nivel) => (
            <li
              key={nivel.id}
              className="rounded-2xl border border-brass-500/20 bg-ink-900/60 p-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-lg text-cream-50">
                  {nivel.id}. {nivel.titulo}
                </span>
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-brass-200">
                  {nivel.costeLlm} {nivel.costeLlm === 1 ? "token" : "tokens"}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-cream-400">
                {nivel.planta} · {nivel.personaje}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-cream-200">{nivel.defensa}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-puertas" className="mt-14">
        <p className="eyebrow">Del vestíbulo al búnker</p>
        <h2
          id="titulo-puertas"
          className="mt-2 font-display text-2xl leading-tight text-cream-50 sm:text-3xl"
        >
          Las cinco puertas
        </h2>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-cream-300">
          Cada planta protege la puerta un poco más: madera con refuerzos de hierro, acero
          institucional con ventana enrejada, blindaje con rueda de bóveda y, arriba del todo,
          la puerta de un búnker. El portero siempre mira desde su mirilla.
        </p>
        <ol className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {niveles.map((nivel) => (
            <li
              key={nivel.id}
              className="flex flex-col items-center rounded-2xl border border-brass-500/20 bg-ink-900/60 px-3 pb-4 pt-5 text-center"
            >
              <DoorStage
                nivel={nivel.id}
                personaje={nivel.personaje}
                animo={nivel.animo}
                abierto={false}
                className="h-[230px] w-[121px] sm:h-[250px] sm:w-[131px]"
              />
              <span className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-brass-300">
                Nivel {nivel.id}
              </span>
              <span className="mt-1 font-display text-lg leading-tight text-cream-50">
                {nivel.titulo}
              </span>
              <span className="mt-1 text-xs leading-snug text-cream-300">{nivel.defensa}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="titulo-arquitectura" className="mt-14">
        <p className="eyebrow">El recorrido de un mensaje</p>
        <h2
          id="titulo-arquitectura"
          className="mt-2 font-display text-2xl leading-tight text-cream-50 sm:text-3xl"
        >
          Arquitectura
        </h2>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-cream-300">
          Siete estaciones entre tu teclado y la base de datos. Ninguna capa se fía de lo que
          devuelve el modelo.
        </p>
        <div className="mt-6 max-w-3xl">
          <ArchitectureDiagram />
        </div>
      </section>

      <section aria-labelledby="titulo-ia" className="mt-14">
        <p className="eyebrow">Lo que hay debajo</p>
        <h2
          id="titulo-ia"
          className="mt-2 font-display text-2xl leading-tight text-cream-50 sm:text-3xl"
        >
          Qué demuestra de IA
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {DEMUESTRA_IA.map((tarjeta) => (
            <article
              key={tarjeta.titulo}
              className="rounded-2xl border border-brass-500/15 bg-ink-900/60 p-5"
            >
              <h3 className="font-display text-lg leading-snug text-cream-50">
                {tarjeta.titulo}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-cream-300">{tarjeta.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="titulo-mitiga" className="mt-14">
        <p className="eyebrow">Contra la inyección</p>
        <h2
          id="titulo-mitiga"
          className="mt-2 font-display text-2xl leading-tight text-cream-50 sm:text-3xl"
        >
          Cómo se mitiga
        </h2>
        <ul className="mt-5 max-w-3xl space-y-3">
          {MITIGACIONES.map((texto) => (
            <li key={texto} className="flex gap-3 text-sm leading-relaxed text-cream-200">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brass-400"
                aria-hidden="true"
              />
              <span>{texto}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14 rounded-2xl border border-brass-500/20 bg-ink-900/60 p-5 sm:p-6">
        <h2 className="font-display text-xl text-cream-50">Sigue por tu cuenta</h2>
        <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-cream-300">
          Puedes leer cómo tratamos los datos o llamar directamente a la puerta de la planta baja.
          No hay ningún secreto real detrás.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Link href="/jugar/1" className={CLASE_BOTON_PRIMARIO}>
            Llamar a la puerta
            <IconoFlecha className="h-4 w-4" />
          </Link>
          <Link href="/privacidad" className={CLASE_BOTON_SECUNDARIO}>
            Aviso de privacidad
          </Link>
        </div>
      </section>
    </main>
  );
}
