import { describe, expect, it } from "vitest";
import { splitPromptBlocks } from "@/components/SafeMarkdown";

describe("splitPromptBlocks", () => {
  it("separates a prompt block from normal text", () => {
    const parts = splitPromptBlocks("Intro\n```prompt\n# Login Page\nBuild it\n```\nDone");
    expect(parts.map((p) => p.kind)).toEqual(["md", "prompt", "md"]);
    expect(parts[1].text).toBe("# Login Page\nBuild it");
  });
  it("leaves ordinary code blocks alone", () => {
    expect(splitPromptBlocks("```ts\nconst a = 1;\n```").every((p) => p.kind === "md")).toBe(true);
  });
});
