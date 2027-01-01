type ProgressRingProps = {
  /** From 0 to 1. */
  progress: number;
  /** Out of 100, the width of the whole ring. */
  thickness?: number;
};

export function ProgressRing({ progress, thickness = 6 }: ProgressRingProps) {
  const radius = 49 - thickness / 2;
  const length = 2 * Math.PI * radius;
  const circle = {
    cx: 50,
    cy: 50,
    r: radius,
    fill: "none",
    strokeWidth: thickness,
  };
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="-rotate-90">
      <circle {...circle} stroke="var(--color-line)" />
      <circle
        {...circle}
        stroke="var(--color-accent)"
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - Math.min(1, Math.max(0, progress)))}
        // A round cap would draw a dot at zero.
        opacity={progress > 0 ? 1 : 0}
        className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
      />
    </svg>
  );
}
