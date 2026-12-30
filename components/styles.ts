const button =
  "inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export const primaryButton = `${button} bg-accent text-accent-ink hover:bg-accent/90 active:bg-accent/80`;
export const secondaryButton = `${button} border border-line bg-surface text-foreground hover:bg-line/60 active:bg-line`;
export const dangerButton = `${button} bg-danger text-accent-ink hover:bg-danger/90 active:bg-danger/80`;

export const card = "rounded-2xl border border-line bg-surface p-5";
