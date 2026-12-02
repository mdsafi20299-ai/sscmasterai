import { describe, expect, it } from "vitest";
import { ARIJIT_SINGH_TRACKS, AUTHORIZED_MUSIC_TRACKS, isOfficialYoutubeTrack, matchesMusicTrackSearch, SHREYA_GHOSHAL_CHANNEL, SHREYA_GHOSHAL_TRACKS, TANVEER_EVAN_CHANNEL, TANVEER_EVAN_TRACKS } from "@/data/tanveerEvanTracks";

describe("authorized music library", () => {
  it("points the artist collection to the official YouTube channel", () => {
    expect(TANVEER_EVAN_CHANNEL).toBe("https://www.youtube.com/@TanveerEvan");
  });

  it("uses unique video IDs and YouTube URLs without storing audio assets", () => {
    expect(new Set(TANVEER_EVAN_TRACKS.map((track) => track.videoId)).size).toBe(TANVEER_EVAN_TRACKS.length);
    expect(TANVEER_EVAN_TRACKS.every(isOfficialYoutubeTrack)).toBe(true);
    expect(TANVEER_EVAN_TRACKS.every((track) => track.artist === "Tanveer Evan")).toBe(true);
  });

  it("keeps Arijit Singh playback on the verified official YouTube video", () => {
    expect(ARIJIT_SINGH_TRACKS).toHaveLength(1);
    expect(ARIJIT_SINGH_TRACKS[0]?.videoId).toBe("BddP6PYo2gs");
    expect(ARIJIT_SINGH_TRACKS.every(isOfficialYoutubeTrack)).toBe(true);
  });

  it("includes Shreya Ghoshal's verified official Bairi Piya video", () => {
    expect(SHREYA_GHOSHAL_CHANNEL).toBe("https://www.youtube.com/@ShreyaGhoshalOfficial");
    expect(SHREYA_GHOSHAL_TRACKS).toHaveLength(1);
    expect(SHREYA_GHOSHAL_TRACKS[0]?.videoId).toBe("qJa_WD5mNho");
    expect(SHREYA_GHOSHAL_TRACKS[0]?.sourceUrl).toBe("https://www.youtube.com/watch?v=qJa_WD5mNho");
    expect(SHREYA_GHOSHAL_TRACKS.every(isOfficialYoutubeTrack)).toBe(true);
    expect(AUTHORIZED_MUSIC_TRACKS.some((track) => track.videoId === "qJa_WD5mNho")).toBe(true);
  });

  it("rejects sources that do not exactly match the YouTube video ID", () => {
    expect(isOfficialYoutubeTrack({ videoId: "o7In7se2Kl4", sourceUrl: "https://example.com/watch?v=o7In7se2Kl4" })).toBe(false);
    expect(AUTHORIZED_MUSIC_TRACKS.every(isOfficialYoutubeTrack)).toBe(true);
  });

  it("searches song, singer, album, language, category, and genre metadata", () => {
    const track = { title: "Kesariya", artist: "Arijit Singh", albumName: "Brahmastra", language: "hi", category: "famous", genre: "Romantic" };
    for (const term of ["Kesariya", "Arijit", "Brahmastra", "Hindi", "famous", "Romantic"]) {
      expect(matchesMusicTrackSearch(track, term)).toBe(true);
    }
    expect(matchesMusicTrackSearch(track, "jazz")).toBe(false);
  });
});