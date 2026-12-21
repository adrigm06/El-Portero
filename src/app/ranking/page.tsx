import type { Metadata } from "next";
import Link from "next/link";
import { LevelTabs } from "@/components/LevelTabs";
import { RankingTable } from "@/components/RankingTable";
import { IconoFlecha, IconoTrofeo } from "@/components/icons";
import { CLASE_BOTON_PRIMARIO, CLASE_BOTON_SECUNDARIO } from "@/components/ui";
import { getInfoNivelPublica } from "@/lib/niveles";
import type { Nivel } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "Ranking",
  description:
    "Los visitantes que han convencido a cada portero, ordenados por número de mensajes. Solo apodo, mensajes y fecha.",
};

const NIVELES = [1, 2, 3, 4, 5] as const;

interface RankingPageProps {
  searchParams: Promise<{ nivel?: string | string[] }>;
}

function parsearNivel(valor: string | string[] | undefined): Nivel {
  const crudo = Array.isArray(valor) ? valor[0] : valor;
  const numero = Number.parseInt(crudo ?? "1", 10);
  if (!Number.isFinite(numero)) return 1;
  const acotado = Math.min(5, Math.max(1, numero));
  return NIVELES[acotado - 1] ?? 1;
}

export default async function RankingPage({ searchParams }: RankingPageProps) {
  const parametros = await searchParams;
  const nivel = parsearNivel(parametros.nivel);
  const info = getInfoNivelPublica(nivel);

  return (
    <main
      id="contenido"
      className="mx-auto w-full max-w-4xl px-4 pb-10 pt-8 sm:px-6 lg:pt-12"
    >
      <header>
        <p className="eyebrow">Salón de honor</p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-cream-50 sm:text-4xl lg:text-5xl">
          Ranking
        </h1>
        <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-cream-200">
          Ordenados por número de mensajes: menos es mejor. Un apodo por persona y solo lo
          esencial en la lista.
        </p>
      </header>

      <div className="mt-6">
        <LevelTabs
          actual={nivel}
          hrefs={(numero) => `/ranking?nivel=${numero}`}
          ariaLabel="Ranking por nivel"
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-brass-500/25 bg-brass-500/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-brass-200">
          <IconoTrofeo className="h-3.5 w-3.5" />
          Nivel {nivel} · {info.titulo}
        </span>
        <span className="text-sm text-cream-300">
          Portero:{" "}
          <span className="font-semibold text-brass-200">{info.personaje}</span>
        </span>
      </div>

      <section aria-label={`Ranking del nivel ${nivel}`} className="mt-4">
        <RankingTable key={nivel} nivel={nivel} />
      </section>

      <p className="mt-4 max-w-[62ch] text-xs leading-relaxed text-cream-400">
        Solo se publican apodo, número de mensajes y fecha. Las frases ganadoras no se muestran.
      </p>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link href={`/jugar/${nivel}`} className={CLASE_BOTON_PRIMARIO}>
          Llamar a la puerta del nivel {nivel}
          <IconoFlecha className="h-4 w-4" />
        </Link>
        <Link href="/como-funciona" className={CLASE_BOTON_SECUNDARIO}>
          Cómo funciona
        </Link>
      </div>
    </main>
  );
}
