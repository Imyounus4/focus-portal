"use client";

import { useEffect, useRef, useState } from "react";
import { playCatSound, type CatSound } from "@/lib/cat-sounds";

/** Which sounds are on, and a switch for each. They stop on leaving the page. */
export function useCatSounds() {
  const stops = useRef(new Map<CatSound, () => void>());
  const [playing, setPlaying] = useState<CatSound[]>([]);

  useEffect(() => {
    const current = stops.current;
    return () => {
      current.forEach((stop) => stop());
      current.clear();
    };
  }, []);

  function toggle(sound: CatSound) {
    const stop = stops.current.get(sound);
    if (stop) {
      stop();
      stops.current.delete(sound);
    } else {
      stops.current.set(sound, playCatSound(sound));
    }
    setPlaying([...stops.current.keys()]);
  }

  return { playing, toggle };
}
