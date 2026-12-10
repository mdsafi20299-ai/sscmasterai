import { describe, expect, it } from "vitest";
import { MAX_CHAT_IMAGES, mergeChatImages, messageImages } from "@/lib/chatImages";

describe("chat photo limit", () => {
  it("allows up to 10 photos", () => {
    const picked = Array.from({ length: 12 }, (_, i) => `p${i}`);
    const { images, dropped } = mergeChatImages([], picked);
    expect(MAX_CHAT_IMAGES).toBe(10);
    expect(images).toHaveLength(10);
    expect(dropped).toBe(2);
  });
  it("counts photos already attached", () => {
    const { images, dropped } = mergeChatImages(["a", "b", "c"], ["d", "e", "f", "g", "h", "i", "j", "k"]);
    expect(images).toEqual(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"]);
    expect(dropped).toBe(1);
  });
  it("lists every photo on a message in order", () => {
    expect(messageImages({ image: "a", extraImages: ["b", "c"] })).toEqual(["a", "b", "c"]);
    expect(messageImages({})).toEqual([]);
  });
});
