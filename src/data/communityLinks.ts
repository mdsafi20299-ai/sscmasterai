/** Official SSC Master AI social links shown on the Community screen. */
export const COMMUNITY_LINKS = {
  whatsappChannel: "https://whatsapp.com/channel/0029Vb9F9c889ingO5nNK71X",
  instagramProfile: "https://www.instagram.com/ssc_master_ai?jplx=MTNyYW9zOXB6NTNsZg==",
  instagramMessage: "https://ig.me/m/ssc_master_ai",
  instagramUsername: "ssc_master_ai",
  tiktokProfile: "https://www.tiktok.com/@sscmasterai?_r=1&_t=ZS-9By6CaZJ93U",
  tiktokUsername: "sscmasterai",
  facebookProfile: "https://www.facebook.com/profile.php?id=61593907846612",
  facebookMessage: "https://m.me/61593907846612",
  adminPhoneDisplay: "01826080348",
  adminMessageDefault: "Hello SSC Master AI Admin, I need assistance.",
} as const;

/** Bangladeshi local mobile number (01XXXXXXXXX) → international digits for wa.me (8801XXXXXXXXX). */
export function toBangladeshInternational(localNumber: string): string {
  const digits = localNumber.replace(/\D/g, "");
  if (/^8801\d{9}$/.test(digits)) return digits;
  if (/^01\d{9}$/.test(digits)) return `88${digits}`;
  throw new Error("invalid_bangladesh_mobile");
}

export function adminWhatsAppUrl(message: string, localNumber: string = COMMUNITY_LINKS.adminPhoneDisplay): string {
  const text = message.trim();
  const base = `https://wa.me/${toBangladeshInternational(localNumber)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Returns the Instagram profile URL a scanned QR points to, or null when the QR is not an Instagram profile. */
export function instagramProfileFromQr(raw: string): string | null {
  let url: URL;
  try { url = new URL(raw.trim()); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host !== "instagram.com" && host !== "ig.me" && host !== "instagr.am") return null;
  const handle = url.pathname.split("/").filter(Boolean)[host === "ig.me" ? 1 : 0];
  if (!handle || !/^[A-Za-z0-9._]{1,30}$/.test(handle)) return null;
  return `https://www.instagram.com/${handle}`;
}
