import bangla from "@/assets/cover-bangla.png.asset.json";
import english from "@/assets/cover-english.png.asset.json";
import math from "@/assets/cover-math.png.asset.json";
import science from "@/assets/cover-science.png.asset.json";
import bgs from "@/assets/cover-bgs.png.asset.json";
import ethics from "@/assets/cover-ethics.png.asset.json";
import ict from "@/assets/cover-ict.png.asset.json";
import other from "@/assets/cover-other.png.asset.json";
export function schoolBookCover(rawTitle: string): string {
  const title = rawTitle.normalize("NFC");
  if (/English/i.test(title)) return english.url;
  if (/গণিত/.test(title)) return math.url;
  if (/প্রযুক্তি/.test(title)) return ict.url;
  if (/ধর্ম|ইসলাম/.test(title)) return ethics.url;
  if (/বিশ্বপরিচ|ইতিহাস|ভূগোল|নাগরিক/.test(title)) return bgs.url;
  if (/বিজ্ঞান|রসায়ন/.test(title)) return science.url;
  if (/বাংলা|পাঠ|সাহিত্য|সপ্তবর্ণা/.test(title)) return bangla.url;
  return other.url;
}