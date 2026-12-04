import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { normalizeAnswer } from "./security";

const KEYLEN = 64;

/** Salted scrypt hash of the normalized answer, stored as "salt:hash" (hex). */
export function hashAnswer(answer: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(normalizeAnswer(answer), salt, KEYLEN);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyAnswer(answer: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(normalizeAnswer(answer), Buffer.from(saltHex, "hex"), expected.length || KEYLEN);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// Used for unknown emails so the response takes about as long as a real check.
export const DUMMY_HASH = hashAnswer("dummy-answer-not-used");
