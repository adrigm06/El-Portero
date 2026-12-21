"use client";

import { DoorStage } from "@/components/DoorStage";

interface HeroArtProps {
  personaje: string;
}

/** Big idle door + peephole guard for the landing hero. */
export function HeroArt({ personaje }: HeroArtProps) {
  return (
    <div className="relative flex w-full items-center justify-center py-4 lg:py-0">
      <div
        className="glow-warm left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 sm:h-[440px] sm:w-[440px]"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute bottom-2 left-1/2 h-8 w-[62%] -translate-x-1/2 rounded-full bg-black/70 blur-2xl"
        aria-hidden="true"
      />
      <DoorStage
        nivel={1}
        personaje={personaje}
        animo="neutral"
        abierto={false}
        className="relative h-[260px] w-[143px] sm:h-[320px] sm:w-[176px] lg:h-[420px] lg:w-[231px]"
      />
    </div>
  );
}
