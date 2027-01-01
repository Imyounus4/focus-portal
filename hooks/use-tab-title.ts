"use client";

import { useEffect, useRef } from "react";

/** Shows `text` in the browser tab. Null puts the page's own title back. */
export function useTabTitle(text: string | null) {
  const saved = useRef<{ original: string; shown: string } | null>(null);

  // On every render, because Next.js can put the page's title back by itself.
  useEffect(() => {
    if (text === null) return;
    const original = saved.current?.original ?? document.title;
    const shown = `${text} | ${original}`;
    if (document.title !== shown) document.title = shown;
    saved.current = { original, shown };
  });

  const isShowing = text !== null;
  useEffect(() => {
    if (!isShowing) return;
    return () => {
      // Another page may have set its own title by now.
      if (saved.current && document.title === saved.current.shown) {
        document.title = saved.current.original;
      }
      saved.current = null;
    };
  }, [isShowing]);
}
