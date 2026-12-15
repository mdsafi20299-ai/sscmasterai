import { describe, expect, it } from "vitest";
import { bookArtworkTheme, bookLogoStyle } from "@/lib/bookLogo";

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
  it("selects a matching generated cover illustration for common subjects", () => {
    expect(bookArtworkTheme("গণিত")).toBe("mathematics");
    expect(bookArtworkTheme("English for Today")).toBe("language");
    expect(bookArtworkTheme("তথ্য ও যোগাযোগ প্রযুক্তি")).toBe("technology");
    expect(bookArtworkTheme("জীববিজ্ঞান")).toBe("life-science");
    expect(bookArtworkTheme("রসায়ন")).toBe("science");
    expect(bookArtworkTheme("বাংলাদেশ ও বিশ্বপরিচয়")).toBe("geography");
    expect(bookArtworkTheme("বাংলাদেশ ও বিশ্বপরিচয়")).toBe(bookArtworkTheme("বাংলাদেশ ও বিশ্বপরিচয়"));
  });
});
