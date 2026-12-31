const button =
  "inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-full px-5 text-base font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export const primaryButton = `${button} bg-accent text-accent-ink hover:bg-accent/90 active:bg-accent/80`;
export const secondaryButton = `${button} border border-line bg-line/30 text-foreground hover:bg-line active:bg-line`;
export const dangerButton = `${button} bg-danger text-accent-ink hover:bg-danger/90 active:bg-danger/80`;

export const card = "glass rounded-3xl p-5";
