import type { CatMood } from "@/lib/cat-mood";
import type { CatLook } from "@/lib/cats";
import { CatHead, type Expression } from "./cat-head";
import { COAT_COLORS } from "./coats";

/** How the head looks in each mood, for places too small for a whole cat. */
export function expressionFor(mood: CatMood): Expression {
  switch (mood) {
    case "play":
      return "happy";
    case "working":
      return "awake";
    default:
      return mood;
  }
}

function SleepingCat({ look }: { look: CatLook }) {
  const { fur, patches } = COAT_COLORS[look.coat];
  return (
    <>
      <path d="M-66 0C-76-44-34-66 10-62 54-58 76-34 68 0Z" fill={fur} />
      {patches && (
        <path
          d="M26-60C52-54 70-36 69-8 44-10 26-34 26-60Z"
          fill={patches[1]}
        />
      )}
      <g transform="translate(-28 -43)">
        <CatHead look={look} expression="asleep" />
      </g>
    </>
  );
}

function SittingCat({
  look,
  expression,
}: {
  look: CatLook;
  expression: Expression;
}) {
  const { fur, belly, patches } = COAT_COLORS[look.coat];
  const isCheerful = expression === "happy" || expression === "awake";
  return (
    <>
      <path
        className={isCheerful ? "cat-tail" : undefined}
        d={isCheerful ? "M34-8C70-4 74-40 60-58" : "M34-7C52-4 70-5 84-7"}
        stroke={patches?.[1] ?? fur}
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M-40 0C-48-50-28-84 0-84S48-50 40 0Z" fill={fur} />
      {patches && (
        <path
          d="M22-76C42-60 46-34 42-12 28-22 20-48 22-76Z"
          fill={patches[1]}
        />
      )}
      <path d="M-17 0V-36C-17-58 17-58 17-36V0Z" fill={belly} />
      {/* A sad cat hangs its head. */}
      <g transform={`translate(0 ${expression === "sad" ? -86 : -94})`}>
        <CatHead look={look} expression={expression} />
      </g>
    </>
  );
}

/** One flat shape with a tiny face, standing on (0, 0). */
export function CatBody({ look, mood }: { look: CatLook; mood: CatMood }) {
  if (mood === "asleep") return <SleepingCat look={look} />;
  return (
    <>
      <SittingCat look={look} expression={expressionFor(mood)} />
      {mood === "play" && (
        <circle
          className="cat-ball"
          cx="-64"
          cy="-13"
          r="13"
          fill="var(--color-accent)"
        />
      )}
    </>
  );
}

/** A whole cat on its own. Decorative: the text beside it says the same. */
export function CatFigure({
  look,
  mood,
  className,
}: {
  look: CatLook;
  mood: CatMood;
  className?: string;
}) {
  return (
    <svg viewBox="-96 -150 192 156" aria-hidden="true" className={className}>
      <CatBody look={look} mood={mood} />
    </svg>
  );
}
