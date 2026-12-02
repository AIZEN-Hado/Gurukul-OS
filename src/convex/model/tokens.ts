// Random link tokens (invites, guardian requests) and short join codes. A token is shown once;
// only its SHA-256 hash is stored, so a database read can't be turned into a working link.

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export const newToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));

export const hashToken = async (token: string) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))));

// No 0/O, 1/I/L: codes are read aloud and typed on phones
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const newCode = (length = 8) =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");

export const DAY_MS = 24 * 60 * 60 * 1000;
