/** Carries someone's own Gemini key to our API. It is never stored or logged. */
export const GEMINI_KEY_HEADER = "x-gemini-api-key";

/** Loose, because Google may change the format. Headers need plain characters. */
export function looksLikeGeminiKey(key: string): boolean {
  return /^[\w.-]{20,200}$/.test(key);
}
