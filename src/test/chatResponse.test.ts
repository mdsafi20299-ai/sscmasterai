import { describe, expect, it } from "vitest";
import { parseAssistantStream } from "@/lib/chatResponse";

describe("structured AI chat responses", () => {
  it("separates the answer from exactly three follow-up questions", () => {
    expect(parseAssistantStream([
      "Artificial Intelligence helps computers perform tasks that usually need human intelligence.",
      "[[SSC_FOLLOW_UPS]]",
      "1. How does AI learn?",
      "2. What are common AI types?",
      "3. How can I study AI?",
    ].join("\n"))).toEqual({
      content: "Artificial Intelligence helps computers perform tasks that usually need human intelligence.",
      followUps: ["How does AI learn?", "What are common AI types?", "How can I study AI?"],
    });
  });

  it("hides a marker while streamed in partial chunks", () => {
    expect(parseAssistantStream("Answer text\n[[SSC_FOLLOW_U")).toEqual({ content: "Answer text", followUps: [] });
  });

  it("leaves normal answer text intact when no marker is present", () => {
    expect(parseAssistantStream("একটি সাধারণ উত্তর।")).toEqual({ content: "একটি সাধারণ উত্তর।", followUps: [] });
  });
});