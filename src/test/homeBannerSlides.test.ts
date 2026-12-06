import { describe, expect, it } from "vitest";
import { HOME_BANNER_SLIDES } from "@/data/homeBannerSlides";

describe("Home feature banner collection", () => {
  it("keeps exactly 15 image-backed slides with separate titles and real app destinations", () => {
    expect(HOME_BANNER_SLIDES).toHaveLength(15);
    expect(HOME_BANNER_SLIDES.every((slide) => Boolean(slide.image && slide.title && slide.route.startsWith("/") && slide.artwork))).toBe(true);
  });

  it("includes the five requested priority subjects in the opening slides", () => {
    expect(HOME_BANNER_SLIDES.slice(0, 5).map((slide) => slide.title)).toEqual([
      "AI Voice Assistant",
      "Vibe Coding Skill",
      "Credits & Coins",
      "AI Features",
      "A–Z Skill Programs",
    ]);
  });

  it("routes the featured A–Z banners to their full existing curricula", () => {
    expect(HOME_BANNER_SLIDES.find((slide) => slide.title === "Vibe Coding Skill")?.route).toBe("/skills/vibe-coding-mastery");
    expect(HOME_BANNER_SLIDES.find((slide) => slide.title === "Online Marketing")?.route).toBe("/skills/complete-online-marketing-mastery");
  });
});