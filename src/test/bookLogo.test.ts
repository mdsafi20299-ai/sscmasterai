import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { BOOK_ARTWORK_IDS, BOOK_ARTWORK_TITLES, bookArtworkId, bookLogoStyle } from "@/lib/bookLogo";

describe("book logos", () => {
  it("gives the same book a different logo in each class", () => {
    const styles = [6, 7, 8, 9, 10].map((c) => bookLogoStyle("গণিত", c));
    const signatures = new Set(styles.map((s) => `${s.hue}-${s.pattern}-${s.accentHue}`));
    expect(signatures.size).toBe(5);
  });
  it("gives different books in one class different logos", () => {
    const titles = ["বাংলা সাহিত্য", "বাংলা ব্যাকরণ", "English for Today", "English Grammar", "গণিত", "বিজ্ঞান", "তথ্য ও যোগাযোগ প্রযুক্তি", "ইসলাম শিক্ষা"];
    const signatures = new Set(titles.map((t) => { const s = bookLogoStyle(t, 9); return `${s.hue}-${s.pattern}-${s.symbol}`; }));
    expect(signatures.size).toBe(titles.length);
  });
  it("gives Chemistry its symbol however য় is stored", () => {
    expect(bookLogoStyle("রসা\u09dfন", 9).symbol).toBe("⚗");
    expect(bookLogoStyle("রসা\u09af\u09bcন", 9).symbol).toBe("⚗");
  });
  it("uses several cover layouts across one class", () => {
    const titles = ["বাংলা সাহিত্য", "বাংলা ব্যাকরণ", "English for Today", "English Grammar", "গণিত", "বিজ্ঞান", "তথ্য ও যোগাযোগ প্রযুক্তি", "ইসলাম শিক্ষা", "কৃষি শিক্ষা", "চারু ও কারুকলা"];
    expect(new Set(titles.map((t) => bookLogoStyle(t, 8).layout)).size).toBeGreaterThanOrEqual(4);
  });
  it("is stable for the same book", () => {
    expect(bookLogoStyle("গণিত", 9)).toEqual(bookLogoStyle("গণিত", 9));
  });
  it("gives every textbook title its own cover illustration", () => {
    expect(BOOK_ARTWORK_TITLES.length).toBe(57);
    expect(new Set(BOOK_ARTWORK_TITLES.map(bookArtworkId)).size).toBe(57);
    for (const id of BOOK_ARTWORK_IDS) expect(existsSync(`src/assets/book-covers/${id}.webp.asset.json`)).toBe(true);
  });
  it("gives the new primary and Madrasa board books their own artwork", () => {
    expect(bookArtworkId("আমার বাংলা বই")).toBe("amar-bangla-boi");
    expect(bookArtworkId("কুরআন মাজিদ ও তাজভিদ")).toBe("quran-tajweed");
    expect(bookArtworkId("আদদুরুসুল আরাবিয়্যাহ ওয়াল কাওয়াইদ")).toBe("ad-durusul-qawaid");
    expect(bookArtworkId("ইসলামের ইতিহাস")).toBe("islamic-history");
  });
  it("finds a book's illustration however য় is stored, and falls back by subject", () => {
    expect(bookArtworkId("রসা\u09dfন")).toBe("chemistry");
    expect(bookArtworkId("রসা\u09af\u09bcন")).toBe("chemistry");
    expect(bookArtworkId("English for Today")).toBe("english-today");
    expect(bookArtworkId("সাধারণ গণিত অনুশীলন")).toBe("mathematics");
  });
});
