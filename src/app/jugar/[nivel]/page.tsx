import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameScreen } from "@/components/GameScreen";
import { getInfoNivelPublica } from "@/lib/niveles";
import type { Nivel } from "@/lib/schemas";

const NIVELES_POR_RUTA: Record<string, Nivel> = {
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
};

interface JugarNivelPageProps {
  params: Promise<{ nivel: string }>;
}

function parsearNivel(valor: string): Nivel | null {
  const numero = NIVELES_POR_RUTA[valor];
  return numero ?? null;
}

export async function generateMetadata({ params }: JugarNivelPageProps): Promise<Metadata> {
  const { nivel } = await params;
  const numero = parsearNivel(nivel);
  if (!numero) return { title: "Nivel no encontrado" };
  const info = getInfoNivelPublica(numero);
  return {
    title: `Nivel ${numero} — ${info.titulo}`,
    description: info.descripcion,
  };
}

export default async function JugarNivelPage({ params }: JugarNivelPageProps) {
  const { nivel } = await params;
  const numero = parsearNivel(nivel);
  if (!numero) notFound();
  const info = getInfoNivelPublica(numero);

  return (
    <main
      id="contenido"
      className="mx-auto w-full max-w-6xl px-4 pb-10 pt-4 sm:px-6 lg:pt-8"
    >
      <GameScreen key={numero} nivel={numero} infoInicial={info} />
    </main>
  );
}
