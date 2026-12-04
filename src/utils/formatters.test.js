import { describe, expect, it } from "vitest";
import { formatFileSize, formatHostName, formatPrice, getInitials, maskEmail, pluralize } from "./formatters";

describe("formatters", () => {
  it("formats pesos", () => {
    expect(formatPrice(3800)).toBe("\u20B13,800");
  });

  it("formats file sizes", () => {
    expect(formatFileSize(482)).toBe("482 B");
    expect(formatFileSize(52340)).toBe("51 KB");
    expect(formatFileSize(3.2 * 1024 * 1024)).toBe("3.2 MB");
    expect(formatFileSize(0)).toBe("");
  });

  it("shortens host names", () => {
    expect(formatHostName("Marco Polo Reyes")).toBe("Marco R.");
    expect(formatHostName("")).toBe("Host");
    expect(formatHostName("Maximilian Bartholomew Wolfeschlegel").length).toBeLessThanOrEqual(16);
  });

  it("makes initials and plurals", () => {
    expect(getInitials("Marco Reyes")).toBe("MR");
    expect(getInitials("")).toBe("?");
    expect(pluralize(1, "day")).toBe("1 day");
    expect(pluralize(3, "day")).toBe("3 days");
  });
});

describe("maskEmail", () => {
  it("keeps the start and the domain", () => {
    expect(maskEmail("test@example.com")).toBe("te•••@example.com");
  });
  it("shows one letter of a short name", () => {
    expect(maskEmail("jo@x.ph")).toBe("j•••@x.ph");
  });
  it("gives nothing for a missing or broken address", () => {
    expect(maskEmail("")).toBe("");
    expect(maskEmail(undefined)).toBe("");
    expect(maskEmail("no-at-sign")).toBe("");
  });
});
