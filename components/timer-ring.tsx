const RADIUS = 46;
const LENGTH = 2 * Math.PI * RADIUS;

type TimerRingProps = {
  time: string;
  /** From 0 to 1. */
  progress: number;
  caption: string;
  isLarge?: boolean;
};

export function TimerRing({
  time,
  progress,
  caption,
  isLarge = false,
}: TimerRingProps) {
  // Hours need smaller digits to stay inside the ring.
  const isLong = time.length > 5;
  const size = isLarge
    ? isLong
      ? "text-5xl"
      : "text-7xl"
    : isLong
      ? "text-[1.7rem]"
      : "text-[2.6rem]";
  return (
    <div className={`relative shrink-0 ${isLarge ? "size-72" : "size-40"}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="-rotate-90">
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke="var(--color-line)"
          strokeWidth="6"
        />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - Math.min(1, Math.max(0, progress)))}
          // A round cap would draw a dot at zero.
          opacity={progress > 0 ? 1 : 0}
          className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p
          role="timer"
          aria-label="Your time"
          className={`leading-none font-extrabold tabular-nums ${size}`}
        >
          {time}
        </p>
        <p className="mt-1.5 text-xs font-semibold text-muted">{caption}</p>
      </div>
    </div>
  );
}
