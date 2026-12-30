import { describe, expect, it } from "vitest";
import { APP_SCREEN_GUIDE } from "@/data/appScreenGuide";

describe("certificate app screen guide catalogue", () => {
  it("keeps the app screens in the requested reading order", () => {
    expect(APP_SCREEN_GUIDE[0].id).toBe("login");
    expect(APP_SCREEN_GUIDE[1].id).toBe("home");
    expect(APP_SCREEN_GUIDE[2].id).toBe("chat");
    expect(APP_SCREEN_GUIDE[3].id).toBe("voice");
    expect(APP_SCREEN_GUIDE.at(-1)?.id).toBe("owner-founder");
  });

  it("provides a title, route, summary and detailed content for every PDF entry", () => {
    for (const section of APP_SCREEN_GUIDE) {
      expect(section.title.trim()).not.toBe("");
      expect(section.route.startsWith("/")).toBe(true);
      expect(section.summary.trim()).not.toBe("");
      expect(section.details.length).toBeGreaterThan(0);
      for (const detail of section.details) {
        expect(detail.heading.trim()).not.toBe("");
        expect(detail.body.trim()).not.toBe("");
      }
    }
  });

  it("keeps owner age out of the public founder guide", () => {
    const owner = APP_SCREEN_GUIDE.at(-1);
    expect(owner?.id).toBe("owner-founder");
    expect(owner?.details.some((item) => /বয়সসহ ব্যক্তিগত তথ্য এখানে প্রকাশ করা হয়নি/.test(item.body))).toBe(true);
  });
});
