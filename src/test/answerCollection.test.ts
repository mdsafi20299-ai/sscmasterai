import { describe, expect, it } from "vitest";
import { answerContentKey, answerTitle, parseAnswerCollectionKind } from "@/lib/answerCollection";

describe("AI answer collection", () => {
  it("gives the same answer the same key so Like/Save never duplicates it", async () => {
    expect(await answerContentKey("উত্তর ৪")).toBe(await answerContentKey("  উত্তর ৪  "));
    expect(await answerContentKey("উত্তর ৪")).not.toBe(await answerContentKey("উত্তর ৫"));
  });
  it("uses the first answer line as the Profile title", () => {
    expect(answerTitle("\n## **নিউটনের সূত্র**\nবিস্তারিত")).toBe("নিউটনের সূত্র");
  });
  it("opens the Liked list for unknown tabs", () => {
    expect(parseAnswerCollectionKind("saved")).toBe("saved");
    expect(parseAnswerCollectionKind("other")).toBe("liked");
  });
});
