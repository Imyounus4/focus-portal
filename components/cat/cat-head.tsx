import type { CatAccessory } from "@/types/database";
import type { CatLook } from "@/lib/cats";
import { COAT_COLORS } from "./coats";

export type Expression = "asleep" | "awake" | "happy" | "worried" | "sad";

const line = {
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

const EYES: Partial<Record<Expression, string>> = {
  asleep: "M-22 0Q-16 6-10 0M10 0Q16 6 22 0",
  happy: "M-22 2Q-16-6-10 2M10 2Q16-6 22 2",
  sad: "M-22 4Q-16-2-9-3M22 4Q16-2 9-3",
};

const MOUTHS: Partial<Record<Expression, string>> = {
  awake: "M-5 10Q0 15 5 10",
  happy: "M-7 10Q0 18 7 10",
  worried: "M-5 13H5",
  sad: "M-6 15Q0 9 6 15",
};

function Accessory({ kind, face }: { kind: CatAccessory; face: string }) {
  switch (kind) {
    case "none":
      return null;
    case "bell":
      return (
        <>
          <path
            d="M-24 27Q0 40 24 27"
            stroke="#5b8c6b"
            strokeWidth="6"
            {...line}
          />
          <circle cy="36" r="6" fill="#e5b94e" />
        </>
      );
    case "bow":
      return (
        <g transform="translate(27 -27) rotate(24)" fill="#d98880">
          <path
            d="M0 0L-18-10V10ZM0 0L18-10V10Z"
            stroke="#d98880"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle r="5" />
        </g>
      );
    case "scarf":
      return (
        <g stroke="#b5654d" {...line}>
          <path d="M-25 27Q0 41 25 27" strokeWidth="11" />
          <path d="M19 34V43" strokeWidth="12" />
        </g>
      );
    case "glasses":
      return (
        <g stroke={face} strokeWidth="3" {...line}>
          <circle cx="-16" r="12" />
          <circle cx="16" r="12" />
          <path d="M-4 0H4" />
        </g>
      );
    case "crown":
      return (
        <path
          d="M-16-31V-49L-7-40 0-51 7-40 16-49V-31Z"
          fill="#e5b94e"
          stroke="#e5b94e"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
  }
}

/** Drawn around (0, 0), about 84 wide. */
export function CatHead({
  look,
  expression,
}: {
  look: CatLook;
  expression: Expression;
}) {
  const { fur, face, patches } = COAT_COLORS[look.coat];
  const eyes = EYES[expression];
  const mouth = MOUTHS[expression];
  // Ears droop outwards when sad.
  const earTurn = expression === "sad" ? 24 : 0;

  return (
    <g>
      {[-1, 1].map((side) => (
        <path
          key={side}
          transform={`scale(${side} 1) rotate(${earTurn} 24 -18)`}
          d="M36 2L34-38 8-23V0Z"
          fill={patches && side === 1 ? patches[0] : fur}
          stroke={patches && side === 1 ? patches[0] : fur}
          strokeWidth="6"
          strokeLinejoin="round"
        />
      ))}
      <ellipse rx="41" ry="31" fill={fur} />
      {patches && (
        <path d="M4-31C26-31 41-17 41 0 24 2 6-8 4-31Z" fill={patches[0]} />
      )}
      {eyes ? (
        <path d={eyes} stroke={face} strokeWidth="3.5" {...line} />
      ) : (
        <g fill={face}>
          <circle cx="-16" r="4" />
          <circle cx="16" r="4" />
        </g>
      )}
      {mouth && <path d={mouth} stroke={face} strokeWidth="3" {...line} />}
      <Accessory kind={look.accessory} face={face} />
    </g>
  );
}
