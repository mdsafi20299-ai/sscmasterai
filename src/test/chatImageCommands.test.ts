import { describe, expect, it } from "vitest";
import { CHAT_IMAGE_COMMANDS, resolveChatImageRequest } from "@/lib/chatImageCommands";

describe("chat image requests", () => {
  it("offers 8-15 image tools", () => {
    expect(CHAT_IMAGE_COMMANDS.length).toBeGreaterThanOrEqual(8);
    expect(CHAT_IMAGE_COMMANDS.length).toBeLessThanOrEqual(15);
  });
  it("detects Bangla and English image requests", () => {
    expect(resolveChatImageRequest("একটা সুন্দর 3D Lion-এর ছবি বানাও")).not.toBeNull();
    expect(resolveChatImageRequest("generate an image of a cat")).not.toBeNull();
  });
  it("adds the style for a slash tool", () => {
    expect(resolveChatImageRequest("/logo SSC Master")).toContain("logo");
  });
  it("ignores normal questions", () => {
    expect(resolveChatImageRequest("সালোকসংশ্লেষণ কী?")).toBeNull();
    expect(resolveChatImageRequest("/math 2+2")).toBeNull();
  });
  it("handles the crafted image link's long whitespace without a false image request", () => {
    expect(resolveChatImageRequest(`image${" ".repeat(80000)}unrelated`)).toBeNull();
    expect(resolveChatImageRequest(`image${" ".repeat(80000)}draw a tree`)).not.toBeNull();
  }, 1000);
});
