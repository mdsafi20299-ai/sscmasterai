import { describe, expect, it } from "vitest";
import { formatBoardPaperTitle } from "@/lib/boardPaperTitle";

describe("board paper format labels", () => {
  it("keeps MCQ, CQ, or combined format visible in the existing paper title", () => {
    expect(formatBoardPaperTitle("ঢাকা বোর্ড পদার্থবিজ্ঞান ২০২৫", "mcq")).toBe("MCQ · ঢাকা বোর্ড পদার্থবিজ্ঞান ২০২৫");
    expect(formatBoardPaperTitle("কুমিল্লা বোর্ড গণিত ২০২৪", "cq")).toBe("সৃজনশীল CQ · কুমিল্লা বোর্ড গণিত ২০২৪");
    expect(formatBoardPaperTitle("রাজশাহী বোর্ড রসায়ন", "mixed")).toBe("MCQ + CQ · রাজশাহী বোর্ড রসায়ন");
  });
});