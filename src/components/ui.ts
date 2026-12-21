/** Joins class names, skipping falsy values. */
export function cx(...clases: Array<string | false | null | undefined>): string {
  return clases.filter(Boolean).join(" ");
}

export const CLASE_BOTON_PRIMARIO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brass-300 px-5 py-2.5 text-sm font-semibold text-ink-950 shadow-[0_14px_34px_-16px_rgba(232,176,74,0.85)] transition-colors hover:bg-brass-200 active:bg-brass-400 disabled:cursor-not-allowed disabled:bg-brass-500/40 disabled:text-ink-950/60 disabled:shadow-none";

export const CLASE_BOTON_SECUNDARIO =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-brass-500/35 bg-ink-900/70 px-5 py-2.5 text-sm font-semibold text-cream-100 transition-colors hover:border-brass-400/60 hover:bg-ink-800 hover:text-cream-50 disabled:cursor-not-allowed disabled:opacity-50";

export const CLASE_BADGE_BRASS =
  "inline-flex items-center gap-1.5 rounded-full border border-brass-500/35 bg-brass-500/10 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-brass-200";

export const CLASE_BADGE_SAGE =
  "inline-flex items-center gap-1.5 rounded-full border border-sage-500/40 bg-sage-900/60 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-sage-300";

export const CLASE_BADGE_NEUTRO =
  "inline-flex items-center gap-1.5 rounded-full border border-cream-400/25 bg-ink-800/80 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-cream-300";
