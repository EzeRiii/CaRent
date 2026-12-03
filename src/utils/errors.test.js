import { afterEach, describe, expect, it, vi } from "vitest";
import { friendlyMessage } from "./errors";

afterEach(() => vi.unstubAllEnvs());

describe("friendlyMessage", () => {
  it("names the cause of a rules problem while developing", () => {
    vi.stubEnv("DEV", true);
    expect(friendlyMessage("Couldn't save.", { code: "permission-denied" })).toBe(
      "Couldn't save. (Firebase: permission-denied. Check the rules.)",
    );
    expect(friendlyMessage("Couldn't save.", { code: "failed-precondition" })).toMatch(/needs an index/);
  });

  it("leaves other errors alone", () => {
    vi.stubEnv("DEV", true);
    expect(friendlyMessage("Couldn't save.", { code: "unavailable" })).toBe("Couldn't save.");
    expect(friendlyMessage("Couldn't save.", undefined)).toBe("Couldn't save.");
  });

  it("never shows the cause on the live site", () => {
    vi.stubEnv("DEV", false);
    expect(friendlyMessage("Couldn't save.", { code: "permission-denied" })).toBe("Couldn't save.");
  });
});
