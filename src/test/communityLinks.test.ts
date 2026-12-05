import { describe, expect, it } from "vitest";
import { adminWhatsAppUrl, instagramProfileFromQr, toBangladeshInternational } from "@/data/communityLinks";

describe("admin WhatsApp link", () => {
  it("uses the admin number in international format with the prefilled message", () => {
    expect(adminWhatsAppUrl("Hello SSC Master AI Admin, I need assistance."))
      .toBe("https://wa.me/8801826080348?text=Hello%20SSC%20Master%20AI%20Admin%2C%20I%20need%20assistance.");
  });
  it("keeps the user's edited message", () => {
    expect(adminWhatsAppUrl("আমার পেমেন্ট সমস্যা")).toBe(`https://wa.me/8801826080348?text=${encodeURIComponent("আমার পেমেন্ট সমস্যা")}`);
  });
  it("rejects a number that is not a Bangladeshi mobile", () => {
    expect(() => toBangladeshInternational("12345")).toThrow();
  });
});

describe("Instagram QR scanner", () => {
  it("opens Instagram profiles", () => {
    expect(instagramProfileFromQr("https://www.instagram.com/ssc_master_ai?igsh=abc")).toBe("https://www.instagram.com/ssc_master_ai");
    expect(instagramProfileFromQr("https://ig.me/m/ssc_master_ai")).toBe("https://www.instagram.com/ssc_master_ai");
  });
  it("rejects other QR codes", () => {
    expect(instagramProfileFromQr("https://evil.example/instagram.com/x")).toBeNull();
    expect(instagramProfileFromQr("WIFI:S:home;P:secret;;")).toBeNull();
    expect(instagramProfileFromQr("javascript:alert(1)")).toBeNull();
  });
});
