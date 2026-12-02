import { describe, expect, it } from "vitest";
import { createReelsHandle, extractReelsHashtags, getStoryExpiry, normalizeReelsUsername } from "@/lib/reelsRules";

describe("SSC Reels profile and story rules", () => {
  it("sets a story expiry exactly 24 hours after publishing", () => {
    const publishedAt = new Date("2026-12-02T12:00:00.000Z");
    expect(getStoryExpiry(publishedAt)).toBe("2026-12-03T12:00:00.000Z");
  });

  it("creates a stable handle from the linked account ID", () => {
    expect(createReelsHandle("A1b2-C3d4")).toBe("ssca1b2c3d4");
    expect(createReelsHandle("A1b2-C3d4")).toBe(createReelsHandle("A1b2-C3d4"));
  });

  it("normalizes and validates a creator username before creating an ID", () => {
    expect(normalizeReelsUsername(" @SSC_Student.27 ")).toBe("ssc_student.27");
    expect(normalizeReelsUsername("student name")).toBeNull();
    expect(normalizeReelsUsername("ab")).toBeNull();
  });

  it("extracts distinct Bengali and English hashtags from a caption", () => {
    expect(extractReelsHashtags("পড়াশোনা #SSC #SSC #বাংলা")).toEqual(["#ssc", "#বাংলা"]);
  });
});