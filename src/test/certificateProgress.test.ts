import { describe, expect, it } from "vitest";
import { countCurrentlyValidCertificates } from "@/lib/certificateProgress";

describe("verified certificate counts", () => {
  it("counts only certificates whose current server status is valid", () => {
    expect(countCurrentlyValidCertificates([{ status: "valid" }, { status: "revoked" }, { status: "valid" }])).toBe(2);
  });
});