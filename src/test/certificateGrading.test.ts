import { describe, expect, it } from "vitest";
import {
  certificateGrade, certificatePassed, isCertificateSubmissionOnTime,
  sanitizeCertificateQuestions, scoreCertificateAnswers,
} from "../../supabase/functions/_shared/certificate-grading";

describe("certificate grading", () => {
  it("maps marks to the requested grade table", () => {
    expect(certificateGrade(40)).toBe("A+");
    expect(certificateGrade(38)).toBe("A+");
    expect(certificateGrade(37)).toBe("A");
    expect(certificateGrade(35)).toBe("A");
    expect(certificateGrade(34)).toBe("A-");
    expect(certificateGrade(31)).toBe("B+");
    expect(certificateGrade(28)).toBe("B");
    expect(certificateGrade(25)).toBe("B-");
    expect(certificateGrade(22)).toBe("C+");
    expect(certificateGrade(19)).toBe("C");
    expect(certificateGrade(16)).toBe("D");
    expect(certificateGrade(15)).toBe("D");
    expect(certificateGrade(14)).toBe("Fail");
    expect(certificateGrade(0)).toBe("Fail");
  });

  it("passes at 15 of 40", () => {
    expect(certificatePassed(15)).toBe(true);
    expect(certificatePassed(14)).toBe(false);
  });

  it("scores only exact correct option indexes", () => {
    const qs = [0, 1, 2].map((answer) => ({ question: `q${answer}`, options: ["a", "b", "c", "d"], answer }));
    expect(scoreCertificateAnswers(qs, [0, 1, 3])).toBe(2);
    expect(scoreCertificateAnswers(qs, ["0", null, 2])).toBe(1);
    expect(scoreCertificateAnswers(qs, "nope")).toBe(0);
  });

  it("rejects submissions after the 30-minute window plus grace", () => {
    const expires = new Date("2026-01-01T10:30:00Z");
    expect(isCertificateSubmissionOnTime(expires, new Date("2026-01-01T10:31:00Z"))).toBe(true);
    expect(isCertificateSubmissionOnTime(expires, new Date("2026-01-01T10:33:00Z"))).toBe(false);
  });

  it("drops duplicate and malformed questions", () => {
    const result = sanitizeCertificateQuestions([
      { question: "What is 2+2?", options: ["1", "2", "3", "4"], answer: 3 },
      { question: "what is  2+2?", options: ["1", "2", "3", "4"], answer: 3 },
      { question: "Bad", options: ["1", "1", "3", "4"], answer: 0 },
      { question: "Bad2", options: ["1", "2", "3"], answer: 0 },
      { question: "Bad3", options: ["1", "2", "3", "4"], answer: 4 },
    ]);
    expect(result).toHaveLength(1);
  });
});
