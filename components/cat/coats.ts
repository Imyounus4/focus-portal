import type { CatCoat } from "@/types/database";

export type CoatColors = {
  fur: string;
  dark: string;
  belly: string;
  line: string;
  eye: string;
  whisker: string;
  patches?: [string, string];
};

export const COAT_COLORS: Record<CatCoat, CoatColors> = {
  ginger: {
    fur: "#f0a050",
    dark: "#cf7430",
    belly: "#fff1dc",
    line: "#4a2214",
    eye: "#fffbe8",
    whisker: "#fff3df",
  },
  midnight: {
    fur: "#3b3554",
    dark: "#5b5380",
    belly: "#776da3",
    line: "#ffe59a",
    eye: "#ffe071",
    whisker: "#e6defa",
  },
  latte: {
    fur: "#d9a878",
    dark: "#a8703f",
    belly: "#fff4e4",
    line: "#4a2a1a",
    eye: "#fffdf2",
    whisker: "#fff3df",
  },
  calico: {
    fur: "#fffaf4",
    dark: "#4a3a3c",
    belly: "#ffffff",
    line: "#4a2f36",
    eye: "#ffe9a8",
    whisker: "#b99aa0",
    patches: ["#4a3a3c", "#e08a3e"],
  },
  silver: {
    fur: "#a9b0bd",
    dark: "#757d8d",
    belly: "#f5f7fa",
    line: "#2a3040",
    eye: "#e9fff4",
    whisker: "#f5f7fa",
  },
  snow: {
    fur: "#f8f1e7",
    dark: "#d8c8b6",
    belly: "#ffffff",
    line: "#4a3428",
    eye: "#bfe6ff",
    whisker: "#cdb9a4",
  },
};
