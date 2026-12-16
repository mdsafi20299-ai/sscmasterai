import { describe, expect, it } from "vitest";
import { parseYouTubeVideoId } from "@/lib/youtubeVideoId";

describe("YouTube song link parsing", () => {
  it("accepts normal, short, embed, Shorts, and legacy ID forms", () => {
    for (const value of [
      "https://www.youtube.com/watch?v=o7In7se2Kl4",
      "https://youtu.be/o7In7se2Kl4?t=10",
      "https://www.youtube.com/embed/o7In7se2Kl4",
      "https://youtube.com/shorts/o7In7se2Kl4",
      "o7In7se2Kl4",
    ]) expect(parseYouTubeVideoId(value)).toBe("o7In7se2Kl4");
  });

  it("rejects lookalike domains, non-HTTPS URLs, missing IDs, and malformed IDs", () => {
    for (const value of [
      "https://youtube.com.evil.example/watch?v=o7In7se2Kl4",
      "http://youtube.com/watch?v=o7In7se2Kl4",
      "https://youtube.com/watch?v=short",
      "https://example.com/watch?v=o7In7se2Kl4",
      "https://www.youtube.com/@channel",
    ]) expect(parseYouTubeVideoId(value)).toBeNull();
  });
});