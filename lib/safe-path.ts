const BASE = "http://internal.invalid";

/** Returns `path` only if it stays on this site, so `?next=` can't be an open redirect. */
export function safePath(path: unknown, fallback = "/dashboard"): string {
  if (typeof path !== "string" || !path.startsWith("/")) return fallback;
  try {
    const url = new URL(path, BASE);
    return url.origin === BASE ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
