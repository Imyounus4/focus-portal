const STRIPES = Array.from({ length: 17 }, (_, i) => i * 44 - 160);
const TOWN_WINDOWS = [
  [52, 224],
  [66, 232],
  [118, 222],
  [134, 230],
  [156, 220],
];

/*
 * The cat's house, in layers from back to front. Phones see the middle (0 to
 * 390); wider screens also see the bookcase and the plant. Colours follow the
 * light and dark themes. Both graphics modes draw these same layers.
 */

export function HouseDefs() {
  return (
    <defs>
      <linearGradient id="house-wall" x2="0" y2="1">
        <stop stopColor="var(--house-wall-top)" />
        <stop offset="1" stopColor="var(--house-wall-bottom)" />
      </linearGradient>
      <linearGradient id="house-sky" x2="0" y2="1">
        <stop stopColor="var(--house-sky-top)" />
        <stop offset="1" stopColor="var(--house-sky-bottom)" />
      </linearGradient>
      <linearGradient id="house-floor" x2="0" y2="1">
        <stop stopColor="var(--house-floor-top)" />
        <stop offset="1" stopColor="var(--house-floor-bottom)" />
      </linearGradient>
      <radialGradient id="house-glow">
        <stop stopColor="#ffd98a" stopOpacity=".85" />
        <stop offset=".45" stopColor="#ffb75e" stopOpacity=".35" />
        <stop offset="1" stopColor="#ffb75e" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="house-ray" x1="0" y1="0" x2=".7" y2="1">
        <stop stopColor="var(--house-ray)" stopOpacity=".5" />
        <stop offset="1" stopColor="var(--house-ray)" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="house-rim">
        <stop offset=".55" stopColor="#ffdf9e" stopOpacity="0" />
        <stop offset="1" stopColor="#ffdf9e" />
      </linearGradient>
    </defs>
  );
}

/** The wall, and the window with the dusk sky. */
export function BackLayer() {
  return (
    <>
      <rect x="-190" y="-60" width="770" height="400" fill="url(#house-wall)" />
      <g fill="#fff" opacity=".06">
        {STRIPES.map((x) => (
          <rect key={x} x={x} y="-60" width="14" height="384" />
        ))}
      </g>

      {/* Window */}
      <rect
        x="26"
        y="92"
        width="158"
        height="164"
        rx="10"
        fill="var(--house-wood)"
      />
      <rect
        x="34"
        y="100"
        width="142"
        height="148"
        rx="4"
        fill="url(#house-sky)"
      />
      <circle cx="146" cy="130" r="30" fill="var(--house-sun)" opacity=".22" />
      <circle cx="146" cy="130" r="14" fill="var(--house-sun)" />
      <path
        d="M34 214C60 196 84 220 110 204S156 208 176 200V248H34Z"
        fill="var(--house-hills)"
      />
      <g className="house-night">
        {TOWN_WINDOWS.map(([x, y]) => (
          <rect
            key={x}
            x={x}
            y={y}
            width="6"
            height="7"
            rx="1"
            fill="#ffd98a"
          />
        ))}
      </g>
      <path
        d="M102 100H108V248H102ZM34 170H176V176H34Z"
        fill="var(--house-wood)"
      />
      <rect
        x="18"
        y="252"
        width="174"
        height="11"
        rx="4"
        fill="var(--house-wood)"
      />
      <path
        d="M20 84H60C58 140 50 190 24 236 16 236 14 236 14 232ZM190 84H150C152 140 160 190 186 236 194 236 196 236 196 232Z"
        fill="#d98a5b"
      />
      <rect x="8" y="80" width="194" height="8" rx="4" fill="#3a1c1b" />
    </>
  );
}

/** Light falling from the window. */
export function GodRays() {
  return (
    <path
      d="M60 104L100 104 250 400 130 400ZM116 104L136 104 340 400 276 400ZM150 104L174 104 430 400 376 400Z"
      fill="url(#house-ray)"
    />
  );
}

export const LampGlow = () => (
  <circle
    cx="292"
    cy="205"
    r="165"
    fill="url(#house-glow)"
    opacity="var(--house-lamp)"
  />
);

/** Furniture and the floor. The lamp's glow is separate so it can flicker. */
export function MidLayer() {
  return (
    <>
      {/* Shelf */}
      <rect
        x="204"
        y="128"
        width="74"
        height="7"
        rx="3"
        fill="var(--house-wood)"
      />
      <path d="M210 96h9v32h-9Z" fill="#e8b04a" />
      <path d="M220 90h8v38h-8Z" fill="#4f7f86" />
      <path d="M229 99h11v29h-11Z" fill="#d5573f" />
      <path d="M241 93h8v35h-8Z" fill="#f0dcc0" />
      <path
        d="M264 112C254 102 254 94 256 90 262 96 264 102 264 112 266 100 272 94 276 94 276 104 270 110 264 112Z"
        fill="#7fa35c"
      />
      <rect x="256" y="112" width="16" height="16" rx="3" fill="#d98a5b" />

      {/* Door */}
      <rect
        x="306"
        y="128"
        width="104"
        height="212"
        rx="6"
        fill="var(--house-wood)"
      />
      <rect x="314" y="136" width="88" height="204" rx="3" fill="#8c4b33" />
      <path d="M328 150H388V224H328ZM328 238H388V322H328Z" fill="#7a3f2c" />
      <circle cx="323" cy="242" r="5" fill="#ffd36b" />

      {/* Bookcase and plant, for wide screens */}
      <rect
        x="-148"
        y="112"
        width="126"
        height="228"
        rx="6"
        fill="var(--house-wood)"
      />
      <path
        d="M-139 122H-31V184H-139ZM-139 194H-31V256H-139ZM-139 266H-31V330H-139Z"
        fill="#2f1719"
        opacity=".55"
      />
      <path
        d="M-134 138h12v46h-12ZM-92 132h14v52h-14ZM-128 212h14v44h-14ZM-70 208h10v48h-10ZM-134 286h13v44h-13ZM-84 280h12v50h-12Z"
        fill="#e8b04a"
      />
      <path
        d="M-120 144h10v40h-10ZM-76 142h12v42h-12ZM-112 218h12v38h-12ZM-119 292h14v38h-14ZM-70 288h12v42h-12Z"
        fill="#5a939a"
      />
      <path
        d="M-108 134h13v50h-13ZM-60 146h12v38h-12ZM-98 206h10v50h-10ZM-86 214h13v42h-13ZM-103 282h15v48h-15Z"
        fill="#d5573f"
      />
      <path
        d="M482 262C446 232 438 190 446 166 472 188 484 222 482 262ZM482 262C482 214 502 180 526 170 532 206 512 242 482 262ZM482 262C470 206 474 168 486 146 504 172 502 216 482 262Z"
        fill="#7fa35c"
      />
      <path d="M452 262H514L504 340H462Z" fill="#d98a5b" />
      <rect x="446" y="254" width="74" height="16" rx="4" fill="#c4734a" />

      {/* Floor and rug */}
      <rect
        x="-190"
        y="334"
        width="770"
        height="130"
        fill="url(#house-floor)"
      />
      <rect x="-190" y="330" width="770" height="8" fill="var(--house-wood)" />
      <path
        d="M-190 392H580M-40 338V392M260 338V392M90 392V460M430 392V460"
        stroke="#2f1719"
        strokeWidth="2"
        opacity=".35"
      />
      <ellipse cx="190" cy="398" rx="200" ry="44" fill="#c9563f" />
      <ellipse
        cx="190"
        cy="398"
        rx="176"
        ry="35"
        fill="none"
        stroke="#f0c48a"
        strokeWidth="5"
        strokeDasharray="3 11"
        strokeLinecap="round"
      />

      {/* Lamp */}
      <rect x="289" y="196" width="6" height="190" fill="#3a1c1b" />
      <ellipse cx="292" cy="388" rx="25" ry="6" fill="#3a1c1b" />
      <path d="M271 156H313L329 204H255Z" fill="#ffe2a3" />
      <path d="M255 204H329L326 195H258Z" fill="#ffc566" />
    </>
  );
}

export function Cushion() {
  return (
    <>
      {/* Cushion */}
      <ellipse cx="172" cy="392" rx="124" ry="20" fill="#7d2f35" />
      <ellipse cx="172" cy="384" rx="124" ry="20" fill="#e59a6c" />
      <ellipse cx="172" cy="381" rx="106" ry="14" fill="#f2b98a" />
    </>
  );
}
