import type { CatAccessory } from "@/types/database";
import type { CatLook } from "@/lib/cats";
import { COAT_COLORS, type CoatColors } from "./coats";

export type Expression = "asleep" | "awake" | "happy" | "worried" | "sad";

const round = { strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Eyes({
  expression,
  colors,
}: {
  expression: Expression;
  colors: CoatColors;
}) {
  if (expression === "asleep" || expression === "happy") {
    return (
      <path
        d={
          expression === "asleep"
            ? "M-27 1Q-19 9-11 1M11 1Q19 9 27 1"
            : "M-27 4Q-19-7-11 4M11 4Q19-7 27 4"
        }
        stroke={colors.line}
        strokeWidth="3.4"
        fill="none"
        {...round}
      />
    );
  }
  // Sad eyes look down.
  const drop = expression === "sad" ? 3 : 0;
  return (
    <>
      {[-19, 19].map((x) => (
        <g key={x}>
          <ellipse cx={x} rx="9.5" ry="11" fill={colors.eye} />
          <ellipse cx={x} cy={1 + drop} rx="5.5" ry="8" fill="#191320" />
          <circle cx={x - 2} cy={-3 + drop} r="2.4" fill="#fff" />
        </g>
      ))}
      {expression !== "awake" && (
        <path
          d="M-31-12L-14-19M31-12L14-19"
          stroke={colors.line}
          strokeWidth="3"
          {...round}
        />
      )}
      {expression === "sad" && (
        <path
          d="M27 12C32 19 32 26 27 26S22 19 27 12Z"
          fill="#8fd0f5"
          stroke="#fff"
          strokeWidth="1"
        />
      )}
    </>
  );
}

export function Accessory({ kind }: { kind: CatAccessory }) {
  switch (kind) {
    case "none":
      return null;
    case "bell":
      return (
        <>
          <path
            d="M-25 29Q0 43 25 29"
            stroke="#3f8f96"
            strokeWidth="7"
            fill="none"
            {...round}
          />
          <circle cy="39" r="7" fill="#ffd36b" />
          <path
            d="M-4 40H4M0 40V44"
            stroke="#8a5a12"
            strokeWidth="1.8"
            {...round}
          />
        </>
      );
    case "bow":
      return (
        <g transform="translate(27 -30) rotate(24)">
          <path
            d="M0 0C-8-13-22-12-21 0S-8 13 0 0C8-13 22-12 21 0S8 13 0 0Z"
            fill="#e5567d"
          />
          <circle r="5" fill="#ffc2d3" />
        </g>
      );
    case "scarf":
      return (
        <>
          <path d="M-29 25Q0 44 29 25L31 34Q0 55-31 34Z" fill="#c8413a" />
          <path d="M12 38L29 35 34 62 18 65Z" fill="#a8302b" />
          <path
            d="M-18 34L-20 42M0 38V47M18 34L20 42M19 55L32 52"
            stroke="#ffd9a8"
            strokeWidth="3"
            {...round}
          />
        </>
      );
    case "glasses":
      return (
        <g stroke="#6b3a1e" strokeWidth="3" fill="#fff" fillOpacity=".22">
          <circle cx="-19" cy="1" r="14.5" />
          <circle cx="19" cy="1" r="14.5" />
          <path
            d="M-5-1Q0-5 5-1M-33-3L-41-7M33-3L41-7"
            fill="none"
            {...round}
          />
        </g>
      );
    case "crown":
      return (
        <>
          <path
            d="M-18-31L-22-54-9-44 0-60 9-44 22-54 18-31Q0-37-18-31Z"
            fill="#ffc94a"
            stroke="#c98a12"
            strokeWidth="2"
            {...round}
          />
          <circle cy="-43" r="3.5" fill="#e5567d" />
        </>
      );
  }
}

/** Drawn around (0, 0), about 90 wide. */
export function CatHead({
  look,
  expression,
}: {
  look: CatLook;
  expression: Expression;
}) {
  const colors = COAT_COLORS[look.coat];
  const { fur, dark, belly, line, whisker, patches } = colors;
  // Ears droop outwards when sad.
  const earTurn = expression === "sad" ? 26 : 0;

  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1) rotate(${earTurn} 24 -22)`}>
          <path d="M38-14C42-34 40-50 36-54 28-50 16-38 10-30Z" fill={fur} />
          <path
            d="M33-24C35-36 34-42 33-44 28-40 22-34 18-30Z"
            fill="#f7b0a4"
          />
        </g>
      ))}
      <ellipse rx="43" ry="35" fill={fur} />
      {patches ? (
        <>
          <path
            d="M4-35C26-36 43-20 43 0 34 6 18 0 12-12 8-20 4-26 4-35Z"
            fill={patches[1]}
          />
          <path
            d="M-8-34C-28-32-42-18-43-2-34 0-22-6-16-16-12-22-8-28-8-34Z"
            fill={patches[0]}
          />
        </>
      ) : (
        <path
          d="M0-31V-20M-10-29L-8-20M10-29L8-20"
          stroke={dark}
          strokeWidth="4"
          {...round}
        />
      )}
      <ellipse cy="13" rx="19" ry="13" fill={belly} />
      <Eyes expression={expression} colors={colors} />
      <path d="M-4.5 7H4.5L0 12Z" fill="#e5798a" />
      <path
        d={
          expression === "worried" || expression === "sad"
            ? "M-6 21Q0 15 6 21"
            : "M0 12V15Q-5 20-9 16M0 15Q5 20 9 16"
        }
        stroke={line}
        strokeWidth="2.4"
        fill="none"
        {...round}
      />
      <g fill="#f08c96" opacity=".5">
        <ellipse cx="-29" cy="12" rx="6" ry="3.6" />
        <ellipse cx="29" cy="12" rx="6" ry="3.6" />
      </g>
      <path
        d="M-34 8L-52 4M-34 14L-51 16M34 8L52 4M34 14L51 16"
        stroke={whisker}
        strokeWidth="1.6"
        {...round}
      />
      <Accessory kind={look.accessory} />
    </g>
  );
}
