import { describe, expect, it } from "vitest";
import { loginErrorMessage } from "@/lib/auth-errors";

describe("loginErrorMessage", () => {
  it("wrong credentials", () => {
    expect(loginErrorMessage({ message: "Invalid login credentials" })).toBe("Login failed: wrong email or password");
  });
  it("unconfirmed email is told apart from wrong password", () => {
    expect(loginErrorMessage({ message: "Email not confirmed" })).toMatch(/confirm your email/i);
  });
  it("rate limit", () => {
    expect(loginErrorMessage({ message: "Email rate limit exceeded" })).toMatch(/too many/i);
  });
  it("network failure", () => {
    expect(loginErrorMessage({ message: "Failed to fetch" })).toMatch(/network/i);
  });
  it("unknown error shows the real message", () => {
    expect(loginErrorMessage({ message: "Something odd" })).toBe("Login failed: Something odd");
  });
  it("missing error falls back to a generic message", () => {
    expect(loginErrorMessage(null)).toBe("Login failed, please try again");
  });
});
