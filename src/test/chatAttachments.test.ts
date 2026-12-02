import { describe, expect, it } from "vitest";
import { formatChatAttachmentPrompt } from "@/lib/chatAttachments";

describe("chat text attachments", () => {
  it("sends an attached file name and extracted contents with the user's question", () => {
    expect(formatChatAttachmentPrompt("Summarize this", { name: "chapter.pdf", text: "The chapter content." }))
      .toBe("Summarize this\n\n[ফাইল: chapter.pdf]\nThe chapter content.");
  });

  it("allows an attachment to be sent without additional typed text", () => {
    expect(formatChatAttachmentPrompt("  ", { name: "notes.txt", text: "Revision notes." }))
      .toBe("[ফাইল: notes.txt]\nRevision notes.");
  });
});