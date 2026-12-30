import { randomInt } from "node:crypto";

// Leaves out 0/O and 1/I/L, which are easy to misread when shared aloud.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const LENGTH = 6;

export function generateInviteCode(): string {
  return Array.from(
    { length: LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
}

/** Accepts codes typed in lowercase or with spaces and dashes. */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
