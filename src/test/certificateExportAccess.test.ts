import { describe, expect, it } from "vitest";
import { canExportCertificate } from "@/lib/certificateExportAccess";

describe("certificate export permission", () => {
  it("allows exports only for a currently valid certificate", () => {
    expect(canExportCertificate("valid")).toBe(true);
    expect(canExportCertificate("revoked")).toBe(false);
    expect(canExportCertificate(null)).toBe(false);
  });
});