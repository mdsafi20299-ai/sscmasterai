import { describe, expect, it } from "vitest";
import { captionAtProgress, splitNarrationText, subtitleWordAt } from "@/lib/lessonNarration";

describe("lesson narration helpers", () => {
  it("splits Bengali and English lesson text into readable subtitle sentences", () => {
    expect(splitNarrationText("## পাঠ\nআজ শিখি। Next, we practise!"))
      .toEqual(["পাঠ আজ শিখি।", "Next, we practise!"]);
  });

  it("highlights the spoken word from a browser speech boundary offset", () => {
    expect(subtitleWordAt("Learn a new word", 8)).toEqual({ before: "Learn a ", active: "new", after: " word" });
  });

  it("maps server audio progress to a sentence and active character", () => {
    expect(captionAtProgress(["one", "two"], 0.25)).toEqual({ sentenceIndex: 0, charIndex: 2 });
    expect(captionAtProgress(["one", "two"], 0.5)).toEqual({ sentenceIndex: 1, charIndex: 0 });
  });
});