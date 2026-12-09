import { describe, expect, it } from "vitest";
import { createReelsHandle, createReelsPostShareUrl, createReelsProfileShareUrl, extractReelsHashtags, getReelsFeedEndAction, getStoryExpiry, isReelsFeedAtEnd, normalizeReelsUsername } from "@/lib/reelsRules";

describe("SSC Reels profile and story rules", () => {
  it("restarts a scrollable feed only when the viewer reaches the end", () => {
    expect(isReelsFeedAtEnd(550, 400, 1000)).toBe(false);
    expect(isReelsFeedAtEnd(580, 400, 1000)).toBe(true);
    expect(isReelsFeedAtEnd(0, 400, 400)).toBe(false);
  });

  it("loads another page before restarting and does not advance while loading", () => {
    expect(getReelsFeedEndAction(true, true, false, 50)).toBe("load-more");
    expect(getReelsFeedEndAction(true, false, false, 50)).toBe("restart");
    expect(getReelsFeedEndAction(true, true, true, 50)).toBe("none");
    expect(getReelsFeedEndAction(true, false, false, 1)).toBe("none");
  });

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

  it("creates post links that open the exact shared post", () => {
    expect(createReelsPostShareUrl("https://example.test", "post 7")).toBe("https://example.test/ssc-reels?video=post%207");
  });

  it("creates profile links that preserve the creator handle", () => {
    expect(createReelsProfileShareUrl("https://example.test", "@ssc_student")).toBe("https://example.test/ssc-reels?tab=profile&user=%40ssc_student");
  });
});