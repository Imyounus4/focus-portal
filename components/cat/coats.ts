import type { CatCoat } from "@/types/database";

export type CoatColors = {
  fur: string;
  belly: string;
  /** Eyes and mouth. */
  face: string;
  /** Head patch, then body patch. */
  patches?: [string, string];
};

const DARK_FACE = "#24322a";

export const COAT_COLORS: Record<CatCoat, CoatColors> = {
  ginger: { fur: "#e3ac7c", belly: "#fbf0e2", face: DARK_FACE },
  midnight: { fur: "#5b5870", belly: "#85829c", face: "#f4f6f0" },
  latte: { fur: "#b78c6a", belly: "#f1e2d1", face: DARK_FACE },
  calico: {
    fur: "#eee5d7",
    belly: "#fffdf8",
    face: DARK_FACE,
    patches: ["#e3ac7c", "#6b605a"],
  },
  silver: { fur: "#a5aeb3", belly: "#eceff0", face: DARK_FACE },
  snow: { fur: "#e9dfcf", belly: "#fffdf8", face: DARK_FACE },
};
