/** Shared by both scenes, so the room doesn't move when switching modes. */
export const SCENE_SVG = {
  viewBox: "-165 0 720 440",
  preserveAspectRatio: "xMidYMax slice",
  "aria-hidden": true,
  className: "absolute inset-0 -z-10 size-full",
} as const;

/** Where the cat stands: the middle of the cushion. */
export const CAT_SPOT = { x: 172, y: 384 };
