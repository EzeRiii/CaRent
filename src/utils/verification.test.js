import { describe, expect, it } from "vitest";
import { describeVerificationDoc, isAccountVerified, verificationTodo } from "./verification";
import { validateVerificationFile } from "./validators";

const file = (type, mb = 1) => ({ type, size: mb * 1024 * 1024, name: "id.jpg" });

describe("describeVerificationDoc", () => {
  it("treats a missing or unknown entry as not submitted", () => {
    expect(describeVerificationDoc(undefined)).toMatchObject({ status: "none", canUpload: true });
    expect(describeVerificationDoc({ status: "weird" }).status).toBe("none");
  });

  it("lets a pending document be replaced", () => {
    expect(describeVerificationDoc({ status: "pending" })).toMatchObject({ status: "pending", canUpload: true });
  });

  it("locks a verified document and shows when", () => {
    const result = describeVerificationDoc({ status: "verified", reviewed_at: new Date(2025, 2, 10) });
    expect(result).toMatchObject({ status: "verified", canUpload: false });
    expect(result.detail).toBe("Verified March 2025");
  });

  it("shows the reviewer's note on a rejected document", () => {
    expect(describeVerificationDoc({ status: "rejected", note: "Too blurry." }).detail).toBe("Too blurry.");
    expect(describeVerificationDoc({ status: "rejected", note: " " }).detail).toMatch(/clearer/);
  });
});

describe("account verification summary", () => {
  const verified = { status: "verified" };

  it("is verified only when every document is", () => {
    expect(isAccountVerified({ government_id: verified, drivers_license: verified })).toBe(true);
    expect(isAccountVerified({ government_id: verified, drivers_license: { status: "pending" } })).toBe(false);
    expect(isAccountVerified(undefined)).toBe(false);
  });

  it("counts what still needs the member: missing or rejected, not pending", () => {
    expect(verificationTodo({})).toBe(2);
    expect(verificationTodo({ government_id: { status: "pending" } })).toBe(1);
    expect(verificationTodo({ government_id: { status: "rejected" }, drivers_license: verified })).toBe(1);
    expect(verificationTodo({ government_id: verified, drivers_license: { status: "pending" } })).toBe(0);
  });
});

describe("validateVerificationFile", () => {
  it("accepts photos and PDFs up to 5 MB", () => {
    expect(validateVerificationFile(file("image/jpeg"))).toBe("");
    expect(validateVerificationFile(file("application/pdf", 4.9))).toBe("");
  });

  it("rejects other types, big files and no file", () => {
    expect(validateVerificationFile(file("application/msword"))).toMatch(/PDF/);
    expect(validateVerificationFile(file("image/png", 6))).toMatch(/5 MB/);
    expect(validateVerificationFile(null)).toBeTruthy();
  });
});
