import { describe, expect, it } from "vitest";
import { canStartCertificateExam } from "../../supabase/functions/_shared/certificate-scope";

describe("certificate exam curriculum scope", () => {
  it("requires a saved Class and School/Madrasa for education certificates", () => {
    expect(canStartCertificateExam("education", 6, "school")).toBe(true);
    expect(canStartCertificateExam("education", 9, "school", "science")).toBe(true);
    expect(canStartCertificateExam("education", 10, "school")).toBe(false);
    expect(canStartCertificateExam("education", 10, "school", "invalid")).toBe(false);
    expect(canStartCertificateExam("education", 9, "school", "science")).toBe(true);
    expect(canStartCertificateExam("education", 10, "school")).toBe(false);
    expect(canStartCertificateExam("education", 10, "school", "invalid")).toBe(false);
    expect(canStartCertificateExam("education", 10, "madrasa")).toBe(true);
    expect(canStartCertificateExam("education", 10, null)).toBe(false);
    expect(canStartCertificateExam("education", null, "school")).toBe(false);
  });

  it("keeps skill certificates independent of School/Madrasa", () => {
    expect(canStartCertificateExam("skill", null, null)).toBe(true);
  });
});