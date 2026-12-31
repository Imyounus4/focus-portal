"use client";

import { useEffect, useState } from "react";

const DAY = "(prefers-color-scheme: light)";

function readPalette() {
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) =>
    styles.getPropertyValue(`--house-${name}`).trim();
  return {
    isNight: !window.matchMedia(DAY).matches,
    wallTop: color("wall-top"),
    wallBottom: color("wall-bottom"),
    skyTop: color("sky-top"),
    skyBottom: color("sky-bottom"),
    hills: color("hills"),
    sun: color("sun"),
    ray: color("ray"),
    floor: color("floor-top"),
    wood: color("wood"),
  };
}

export type HousePalette = ReturnType<typeof readPalette>;

/** The room's colours from the stylesheet, following light and dark. */
export function useHousePalette(): HousePalette {
  // Only ever runs in the browser: the 3D scene isn't server rendered.
  const [palette, setPalette] = useState(readPalette);
  useEffect(() => {
    const media = window.matchMedia(DAY);
    const update = () => setPalette(readPalette());
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return palette;
}
