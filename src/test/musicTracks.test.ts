import { describe, expect, it } from "vitest";
import { TANVEER_EVAN_CHANNEL, TANVEER_EVAN_TRACKS } from "@/data/tanveerEvanTracks";

describe("authorized music library", () => {
  it("points the artist collection to the official YouTube channel", () => {
    expect(TANVEER_EVAN_CHANNEL).toBe("https://www.youtube.com/@TanveerEvan");
  });

  it("uses unique video IDs and YouTube URLs without storing audio assets", () => {
    expect(new Set(TANVEER_EVAN_TRACKS.map((track) => track.videoId)).size).toBe(TANVEER_EVAN_TRACKS.length);
    expect(TANVEER_EVAN_TRACKS.every((track) => /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]+$/.test(track.sourceUrl) && track.sourceUrl.endsWith(track.videoId))).toBe(true);
    expect(TANVEER_EVAN_TRACKS.every((track) => track.artist === "Tanveer Evan")).toBe(true);
  });
});