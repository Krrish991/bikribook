import { describe, expect, it } from "vitest";
import { fakeQuestionFor, normalizeAnswer, SECURITY_QUESTIONS } from "@/lib/security";
import { hashAnswer, verifyAnswer } from "@/lib/security.server";

describe("security answers", () => {
  it("normalizes trim, case and inner spaces", () => {
    expect(normalizeAnswer("  St.  Mary's   School ")).toBe("st. mary's school");
  });
  it("hash/verify round trip, never stores the plain answer", () => {
    const h = hashAnswer("Delhi");
    expect(h).not.toContain("delhi");
    expect(verifyAnswer("Delhi", h)).toBe(true);
  });
  it("wrong answer fails", () => {
    expect(verifyAnswer("Mumbai", hashAnswer("Delhi"))).toBe(false);
  });
  it("same answer with different case/spaces passes", () => {
    expect(verifyAnswer("  new   DELHI ", hashAnswer("New Delhi"))).toBe(true);
  });
  it("uses a random salt each time", () => {
    expect(hashAnswer("x yz")).not.toBe(hashAnswer("x yz"));
  });
  it("fake question is deterministic per email", () => {
    expect(fakeQuestionFor("A@b.com")).toBe(fakeQuestionFor("a@b.com"));
    expect(SECURITY_QUESTIONS).toContain(fakeQuestionFor("nobody@x.com"));
  });
});
