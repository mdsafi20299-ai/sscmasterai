import { FUN_GAME_CATALOG, type GameCategory, type GameItem } from "@/data/funGamesCatalog";

const CLASS_THEMES: Record<number, { name: string; focus: string; palette: string }> = {
  1: { name: "Tiny Explorers", focus: "ছবি, রং ও সহজ ট্যাপ", palette: "sunny" },
  2: { name: "Curious Cubs", focus: "মিল খোঁজা ও ছোট ধাঁধা", palette: "candy" },
  3: { name: "Bright Builders", focus: "প্যাটার্ন ও দ্রুত চিন্তা", palette: "mint" },
  4: { name: "Quest Makers", focus: "লেভেল ও সংগ্রহ অভিযান", palette: "ocean" },
  5: { name: "Skill Sprinters", focus: "কৌশল ও স্মৃতি", palette: "coral" },
  6: { name: "Pixel Pioneers", focus: "লজিক ও পরিকল্পনা", palette: "violet" },
  7: { name: "Neon Navigators", focus: "স্ট্র্যাটেজি ও রিফ্লেক্স", palette: "cyan" },
  8: { name: "Arcade Architects", focus: "মাল্টি-স্টেপ চ্যালেঞ্জ", palette: "indigo" },
  9: { name: "Nova Challengers", focus: "উন্নত কৌশল ও বিশ্লেষণ", palette: "amber" },
  10: { name: "Elite Game Lab", focus: "মাস্টারি ও কম্বো মিশন", palette: "ruby" },
};

const CLASS_TITLE_PREFIX: Record<number, string> = {
  1: "Little", 2: "Curious", 3: "Bright", 4: "Quest", 5: "Skill",
  6: "Pixel", 7: "Neon", 8: "Arcade", 9: "Nova", 10: "Elite",
};

export function buildClassGameVariants(classLevel: number, category?: GameCategory): GameItem[] {
  const grade = Math.min(10, Math.max(1, Math.round(classLevel)));
  const theme = CLASS_THEMES[grade];
  return FUN_GAME_CATALOG
    .filter((game) => game.category !== "Educational Game" && (!category || game.category === category))
    .map((game) => ({
      ...game,
      id: grade * 1000 + game.id,
      title: `Class ${grade} ${CLASS_TITLE_PREFIX[grade]} ${game.title}`,
      description: `Class ${grade} · ${theme.name}: ${theme.focus}। ${game.description}`,
    }));
}

export function getClassGameTheme(classLevel: number) {
  return CLASS_THEMES[Math.min(10, Math.max(1, Math.round(classLevel)))];
}
