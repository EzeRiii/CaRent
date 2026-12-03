import { describe, expect, it } from "vitest";
import {
  MAX_ATTACHMENT_MB,
  MAX_MESSAGE_LENGTH,
  validateAttachment,
  validateEmail,
  validateMessage,
  validatePassword,
} from "./validators";

describe("validateMessage", () => {
  it("needs text unless there is a file", () => {
    expect(validateMessage("hi")).toBe("");
    expect(validateMessage("   ")).toBe("Message can't be empty.");
    expect(validateMessage("", true)).toBe("");
  });

  it("limits the length", () => {
    expect(validateMessage("a".repeat(MAX_MESSAGE_LENGTH))).toBe("");
    expect(validateMessage("a".repeat(MAX_MESSAGE_LENGTH + 1))).toMatch(/or less/);
    expect(validateMessage("a".repeat(MAX_MESSAGE_LENGTH + 1), true)).toMatch(/or less/);
  });
});

describe("validateAttachment", () => {
  const file = (type, size) => ({ type, size });

  it("accepts photos, PDF and Word files", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp", "application/pdf", "application/msword"]) {
      expect(validateAttachment(file(type, 5000))).toBe("");
    }
    expect(validateAttachment(null)).toBe("");
  });

  it("refuses other types, empty files and files over the limit", () => {
    expect(validateAttachment(file("application/x-msdownload", 5000))).toMatch(/isn't supported/);
    expect(validateAttachment(file("image/png", 0))).toBe("That file is empty.");
    const tooBig = MAX_ATTACHMENT_MB * 1024 * 1024 + 1;
    expect(validateAttachment(file("image/png", tooBig))).toMatch(/too large/);
    expect(validateAttachment(file("image/png", tooBig - 1))).toBe("");
  });
});

describe("sign-up fields", () => {
  it("checks the email", () => {
    expect(validateEmail("a@b.co")).toBe("");
    expect(validateEmail("")).toBe("Email is required.");
    expect(validateEmail("nope")).toBe("Enter a valid email address.");
  });

  it("checks the password length", () => {
    expect(validatePassword("")).toBe("Password is required.");
    expect(validatePassword("12345")).toMatch(/at least/);
    expect(validatePassword("123456")).toBe("");
  });
});
