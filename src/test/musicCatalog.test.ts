import { describe, expect, it } from "vitest";
import { filterCatalog, type CatalogSong } from "@/lib/musicCatalog";

const song = (title: string, artist: string, language: string, popularity: number, sort_order: number, tags: string[] = []): CatalogSong => ({
  id: title, title, artist, language, country: "X", tags, popularity, sort_order, external_url: "https://music.youtube.com/search?q=x",
});
const songs = [song("Zeta", "A", "en", 50, 1), song("Alpha", "B", "en", 50, 2), song("Mid Hit", "C", "en", 95, 3, ["popular"]), song("Top Hit", "D", "bn", 95, 1, ["popular"]), song("Kesariya", "Arijit Singh", "hi", 95, 9)];

describe("music library ordering", () => {
  it("shows popular songs first, then the rest A–Z", () => {
    expect(filterCatalog(songs, "popular", "").map((s) => s.title)).toEqual(["Top Hit", "Mid Hit", "Kesariya"]);
    expect(filterCatalog(songs, "en", "").map((s) => s.title)).toEqual(["Mid Hit", "Alpha", "Zeta"]);
  });
  it("sorts the A–Z All Songs view alphabetically", () => {
    expect(filterCatalog(songs, "all", "").map((s) => s.title)).toEqual(["Alpha", "Kesariya", "Mid Hit", "Top Hit", "Zeta"]);
  });
  it("searches by song, artist and language", () => {
    expect(filterCatalog(songs, "all", "arijit").map((s) => s.title)).toEqual(["Kesariya"]);
    expect(filterCatalog(songs, "all", "hindi").map((s) => s.title)).toEqual(["Kesariya"]);
    expect(filterCatalog(songs, "all", "bangla").map((s) => s.title)).toEqual(["Top Hit"]);
  });
});
