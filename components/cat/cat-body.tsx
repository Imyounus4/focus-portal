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

const round = {
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

function SleepingCat({ look }: { look: CatLook }) {
  const { fur, dark, belly, patches } = COAT_COLORS[look.coat];
  return (
    <>
      <g className="cat-breathe">
        <path
          d="M-84-34C-84-84-30-106 20-102 76-97 108-62 104-28 101-4 66 0 6 0-56 0-84-4-84-34Z"
          fill={fur}
        />
        {patches ? (
          <>
            <path
              d="M20-102C62-98 92-78 101-48 78-40 48-54 34-72 26-82 20-92 20-102Z"
              fill={patches[1]}
            />
            <path
              d="M-30-92C-14-100 4-103 12-102 14-86 2-72-14-72-24-74-30-84-30-92Z"
              fill={patches[0]}
            />
          </>
        ) : (
          <path
            d="M26-98Q34-84 32-70M50-92Q58-78 55-64M73-80Q79-68 76-56"
            stroke={dark}
            strokeWidth="7"
            {...round}
          />
        )}
        <path
          d="M92-26C88-4 44-4 4-11"
          stroke={dark}
          strokeWidth="21"
          {...round}
        />
        <path d="M14-9.5L4-11" stroke={belly} strokeWidth="21" {...round} />
      </g>
      <g transform="translate(-52 -36) rotate(-7)">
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
  const { fur, dark, belly, patches } = COAT_COLORS[look.coat];
  const isCheerful = expression === "happy" || expression === "awake";
  return (
    <>
      <path
        className={isCheerful ? "cat-tail" : undefined}
        d={isCheerful ? "M36-14C84-6 92-44 72-74" : "M36-12C72 0 92-10 96-20"}
        stroke={dark}
        strokeWidth="17"
        {...round}
      />
      <path
        d="M-46-8C-54-60-32-104 0-104S54-60 46-8C44 2-44 2-46-8Z"
        fill={fur}
      />
      {patches ? (
        <path
          d="M20-92C44-76 52-40 47-14 34-20 24-50 20-92Z"
          fill={patches[1]}
        />
      ) : (
        <path
          d="M42-58L30-54M46-40L33-37M-42-58L-30-54M-46-40L-33-37"
          stroke={dark}
          strokeWidth="6"
          {...round}
        />
      )}
      <path d="M-20-84C-28-50-22-14 0-10 22-14 28-50 20-84Z" fill={belly} />
      <ellipse cx="-19" cy="-5" rx="18" ry="9" fill={belly} />
      <ellipse cx="19" cy="-5" rx="18" ry="9" fill={belly} />
      <path
        d="M-23-4V0M-15-4V0M15-4V0M23-4V0"
        stroke={dark}
        strokeWidth="2"
        {...round}
      />
      {/* A sad cat hangs its head. */}
      <g transform={`translate(0 ${expression === "sad" ? -112 : -122})`}>
        <CatHead look={look} expression={expression} />
      </g>
    </>
  );
}

function PlayingCat({ look }: { look: CatLook }) {
  const { fur, dark, belly, patches } = COAT_COLORS[look.coat];
  return (
    <>
      <g transform="translate(-24 0)">
        <g className="cat-pounce">
          <path
            className="cat-tail"
            d="M-50-48C-78-54-90-80-78-104"
            stroke={dark}
            strokeWidth="14"
            {...round}
          />
          <path
            d="M30-34L62-14M-40-36L-62-8"
            stroke={dark}
            strokeWidth="14"
            {...round}
          />
          <path
            d="M-60-42C-58-72-10-76 30-72 58-66 60-36 34-28 0-22-30-16-50-24-58-28-60-34-60-42Z"
            fill={fur}
          />
          {patches ? (
            <path
              d="M-20-73C0-76 20-74 30-72 28-56 4-50-10-58Z"
              fill={patches[1]}
            />
          ) : (
            <path
              d="M-20-72V-60M-2-73V-60M16-73V-61"
              stroke={dark}
              strokeWidth="6"
              {...round}
            />
          )}
          <path
            d="M22-34L30-7M-30-30L-36-7"
            stroke={fur}
            strokeWidth="14"
            {...round}
          />
          <path
            d="M30-8V-7M-36-8V-7M61-15L62-14"
            stroke={belly}
            strokeWidth="14"
            {...round}
          />
          <g transform="translate(52 -84) scale(.86)">
            <CatHead look={look} expression="happy" />
          </g>
        </g>
      </g>
      <path
        d="M66-4C44 4 20 2 4-2"
        stroke="#e5567d"
        strokeWidth="3"
        {...round}
      />
      <g className="cat-yarn">
        <circle cx="82" cy="-20" r="20" fill="#e5567d" />
        <path
          d="M66-30Q82-40 98-28M63-20Q82-32 101-16M66-9Q84-22 98-8M74-38Q66-20 78-1"
          stroke="#ffb3c8"
          strokeWidth="2.5"
          {...round}
        />
      </g>
    </>
  );
}

/** Drawn standing on (0, 0). */
export function CatBody({ look, mood }: { look: CatLook; mood: CatMood }) {
  return (
    <>
      <ellipse cy="1" rx={mood === "asleep" ? 100 : 66} ry="8" opacity=".2" />
      {mood === "asleep" && <SleepingCat look={look} />}
      {mood === "play" && <PlayingCat look={look} />}
      {mood !== "asleep" && mood !== "play" && (
        <SittingCat look={look} expression={expressionFor(mood)} />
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
    <svg viewBox="-112 -188 224 200" aria-hidden="true" className={className}>
      <CatBody look={look} mood={mood} />
    </svg>
  );
}
