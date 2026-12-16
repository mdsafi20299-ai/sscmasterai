import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HOME_BANNER_SLIDES } from "@/data/homeBannerSlides";

const appRoutes = new Set([...readFileSync("src/App.tsx", "utf8").matchAll(/path="([^"]+)"/g)].map((match) => match[1]));

describe("Home feature banner collection", () => {
  it("keeps exactly 15 slides, each with its own artwork and title", () => {
    expect(HOME_BANNER_SLIDES).toHaveLength(15);
    expect(new Set(HOME_BANNER_SLIDES.map((slide) => slide.image)).size).toBe(15);
    expect(new Set(HOME_BANNER_SLIDES.map((slide) => slide.title)).size).toBe(15);
  });

  it("opens with the AI Voice Assistant banner", () => {
    expect(HOME_BANNER_SLIDES[0].title).toBe("AI Voice Assistant");
  });

  it("sends every banner to a real screen in the app", () => {
    for (const slide of HOME_BANNER_SLIDES) expect(appRoutes.has(slide.route.split("?")[0])).toBe(true);
  });
});
