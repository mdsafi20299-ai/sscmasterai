export type ThemePaletteCategory = "gradient" | "nature" | "character" | "solid" | "premium" | "neon" | "glass" | "minimal" | "dark" | "custom";

export const THEME_CATEGORIES: Array<{ id: ThemePaletteCategory | "all"; label: string }> = [
  { id: "all", label: "সব" },
  { id: "gradient", label: "গ্রেডিয়েন্ট" },
  { id: "nature", label: "প্রকৃতি" },
  { id: "character", label: "কার্টুন ও অ্যানিমে" },
  { id: "solid", label: "সলিড কালার" },
  { id: "premium", label: "প্রিমিয়াম" },
  { id: "neon", label: "নিয়ন" },
  { id: "glass", label: "গ্লাসমরফিজম" },
  { id: "minimal", label: "মিনিমাল" },
  { id: "dark", label: "ডার্ক" },
  { id: "custom", label: "নিজস্ব থিম" },
];

export const SHELL_PRESETS = [
  { id: "ocean", name: "Ocean Current", description: "গভীর নীল, আকাশি ও সমুদ্রের ছোঁয়া", category: "gradient", colors: ["#1D4ED8", "#38BDF8", "#E0F2FE", "#0E7490"] },
  { id: "sunset", name: "Sunset Field", description: "সন্ধ্যার গোলাপি, কমলা ও নীল", category: "gradient", colors: ["#E11D48", "#FB923C", "#FFF1E6", "#2563EB"] },
  { id: "citrus", name: "Citrus Garden", description: "লেবু-সবুজ আর নরম হলুদ", category: "gradient", colors: ["#65A30D", "#FACC15", "#F7FEE7", "#06B6D4"] },
  { id: "arctic", name: "Arctic Glass", description: "হিমবাহের নীল ও পরিষ্কার আকাশ", category: "gradient", colors: ["#2563EB", "#7DD3FC", "#EFF6FF", "#0F766E"] },
  { id: "night-sky", name: "Night Sky", description: "চাঁদ-তারার নীল রাত", category: "gradient", colors: ["#172554", "#38BDF8", "#E0F2FE", "#A855F7"] },
  { id: "berry", name: "Berry Pop", description: "বেরি রঙে সতেজ mint", category: "gradient", colors: ["#BE185D", "#6EE7B7", "#FDF2F8", "#F59E0B"] },
  { id: "sky-blue", name: "Sky Blue", description: "শান্ত, উজ্জ্বল ও সতেজ", category: "gradient", colors: ["#3B82F6", "#93C5FD", "#EFF6FF", "#60A5FA"] },
  { id: "purple-dream", name: "Purple Dream", description: "স্বপ্নময় বেগুনি ঢেউ", category: "gradient", colors: ["#7C3AED", "#C4B5FD", "#F5F3FF", "#A855F7"] },
  { id: "pink-love", name: "Pink Love", description: "নরম গোলাপি ও মিষ্টি আলো", category: "gradient", colors: ["#DB2777", "#F9A8D4", "#FFF1F2", "#FB7185"] },
  { id: "green-nature", name: "Green Nature", description: "পাতার সবুজ থেকে হালকা mint", category: "gradient", colors: ["#059669", "#6EE7B7", "#ECFDF5", "#22C55E"] },
  { id: "teal-ocean", name: "Teal Ocean", description: "স্বচ্ছ জল আর ঢেউয়ের রং", category: "gradient", colors: ["#0891B2", "#67E8F9", "#ECFEFF", "#14B8A6"] },
  { id: "lavender", name: "Lavender", description: "ল্যাভেন্ডারের কোমল বেগুনি", category: "gradient", colors: ["#8B5CF6", "#C4B5FD", "#F5F3FF", "#DDD6FE"] },

  { id: "forest", name: "Forest Canopy", description: "পাতার সবুজ ও শীতল জল", category: "nature", colors: ["#166534", "#2DD4BF", "#ECFDF5", "#84CC16"] },
  { id: "meadow", name: "Meadow Bloom", description: "বুনো ফুল ও বসন্তের সবুজ", category: "nature", colors: ["#16A34A", "#F9A8D4", "#FDF2F8", "#FACC15"] },
  { id: "coral-reef", name: "Coral Reef", description: "প্রবালের উষ্ণতা আর নীল জল", category: "nature", colors: ["#0F766E", "#FB7185", "#F0FDFA", "#FBBF24"] },
  { id: "wildlife", name: "Wildlife Atlas", description: "জঙ্গল, অ্যাম্বার ও নদীর নীল", category: "nature", colors: ["#166534", "#F59E0B", "#F0FDF4", "#0EA5E9"] },
  { id: "mountain-lake", name: "Mountain Lake", description: "পাহাড়ি হ্রদ আর নির্মল আকাশ", category: "nature", colors: ["#2563EB", "#7DD3FC", "#DBEAFE", "#0F766E"] },
  { id: "sunset-ocean", name: "Sunset Ocean", description: "সমুদ্রের বুকে বেগুনি সূর্যাস্ত", category: "nature", colors: ["#7C3AED", "#FB7185", "#FFF7ED", "#EA580C"] },
  { id: "sakura-blossom", name: "Sakura Blossom", description: "সাকুরা ফুলের কোমল গোলাপি", category: "nature", colors: ["#DB2777", "#FBCFE8", "#FDF2F8", "#F472B6"] },
  { id: "forest-waterfall", name: "Forest Waterfall", description: "জলপ্রপাত ঘেরা সবুজ বন", category: "nature", colors: ["#047857", "#34D399", "#ECFDF5", "#0EA5E9"] },
  { id: "beach-sunset", name: "Beach Sunset", description: "সোনালি সৈকত ও কমলা সূর্য", category: "nature", colors: ["#EA580C", "#FDBA74", "#FFF7ED", "#FBBF24"] },
  { id: "night-lake", name: "Night Lake", description: "চাঁদের আলোয় নীল হ্রদ", category: "nature", colors: ["#1E3A8A", "#38BDF8", "#E0F2FE", "#0F172A"] },
  { id: "white-room", name: "White Room", description: "সাদা আলোয় মিনিমাল সবুজ", category: "nature", colors: ["#64748B", "#A3E635", "#F8FAFC", "#CBD5E1"] },
  { id: "tropical-sea", name: "Tropical Sea", description: "গ্রীষ্মময় ফিরোজা সমুদ্র", category: "nature", colors: ["#0891B2", "#67E8F9", "#ECFEFF", "#14B8A6"] },

  { id: "cat-blue", name: "Cat (Blue)", description: "নীল চোখের মিষ্টি বিড়ালের রং", category: "character", colors: ["#2563EB", "#7DD3FC", "#EFF6FF", "#A5F3FC"] },
  { id: "anime-girl-purple", name: "Anime Girl (Purple)", description: "বেগুনি আলো ও কল্পনার আভা", category: "character", colors: ["#7C3AED", "#C4B5FD", "#F5F3FF", "#EC4899"] },
  { id: "bunny-pink", name: "Bunny (Pink)", description: "ফুলেল গোলাপি আর কোমল হৃদয়", category: "character", colors: ["#DB2777", "#FBCFE8", "#FFF1F2", "#FB7185"] },
  { id: "panda-green", name: "Panda (Green)", description: "বাঁশপাতার সতেজ সবুজ", category: "character", colors: ["#15803D", "#86EFAC", "#F0FDF4", "#14532D"] },
  { id: "fox-orange", name: "Fox (Orange)", description: "বনের শিয়ালের উষ্ণ কমলা", category: "character", colors: ["#C2410C", "#FDBA74", "#FFF7ED", "#EA580C"] },
  { id: "pikachu-yellow", name: "Pikachu (Yellow)", description: "উজ্জ্বল হলুদ ও বিদ্যুতের ঝলক", category: "character", colors: ["#CA8A04", "#FDE047", "#FEFCE8", "#F59E0B"] },
  { id: "dolphin-cyan", name: "Dolphin (Cyan)", description: "ঢেউয়ের নীল আর আকাশি জল", category: "character", colors: ["#0891B2", "#67E8F9", "#ECFEFF", "#0284C7"] },
  { id: "lion-red", name: "Lion (Red)", description: "সূর্যাস্তের লাল ও সাহসী আভা", category: "character", colors: ["#B91C1C", "#FB923C", "#FFF7ED", "#7F1D1D"] },
  { id: "boy-teal", name: "Boy (Teal)", description: "শহুরে teal ও শীতল নীল", category: "character", colors: ["#0F766E", "#5EEAD4", "#F0FDFA", "#0E7490"] },
  { id: "sleeping-cat-indigo", name: "Sleeping Cat (Indigo)", description: "নিঝুম রাতের indigo আকাশ", category: "character", colors: ["#3730A3", "#818CF8", "#EEF2FF", "#312E81"] },
  { id: "lavender-cat", name: "Lavender Cat", description: "ল্যাভেন্ডার ফুলের শান্ত রং", category: "character", colors: ["#7C3AED", "#C4B5FD", "#F5F3FF", "#A78BFA"] },
  { id: "brown-bear", name: "Brown Bear", description: "বনের উষ্ণ বাদামি ও পাতার সবুজ", category: "character", colors: ["#854D0E", "#D6A679", "#FEF3C7", "#365314"] },
  { id: "black-wolf", name: "Black Wolf", description: "চাঁদের আলোয় charcoal ও নীল", category: "character", colors: ["#1F2937", "#64748B", "#F1F5F9", "#38BDF8"] },
  { id: "white-fox", name: "White Fox", description: "তুষারসাদা আর বরফ-নীল", category: "character", colors: ["#475569", "#BAE6FD", "#F8FAFC", "#94A3B8"] },
  { id: "boy-sky-blue", name: "Boy (Sky Blue)", description: "খোলা আকাশের নীল ও সাদা", category: "character", colors: ["#0284C7", "#7DD3FC", "#F0F9FF", "#2563EB"] },

  { id: "rose-pink", name: "Rose Pink", description: "গোলাপের কোমল ও রোমান্টিক রং", category: "solid", colors: ["#E11D48", "#FDA4AF", "#FFF1F2", "#BE185D"] },
  { id: "mint-green", name: "Mint Green", description: "সতেজ mint ও পাতার সবুজ", category: "solid", colors: ["#059669", "#6EE7B7", "#ECFDF5", "#14B8A6"] },
  { id: "deep-blue", name: "Deep Blue", description: "স্থির, গভীর নীলের সংমিশ্রণ", category: "solid", colors: ["#1E3A8A", "#60A5FA", "#EFF6FF", "#172554"] },
  { id: "golden-yellow", name: "Golden Yellow", description: "আনন্দময় সোনালি ও সূর্যের রং", category: "solid", colors: ["#CA8A04", "#FDE047", "#FEFCE8", "#F59E0B"] },
  { id: "teal-blue", name: "Teal Blue", description: "ভারসাম্যপূর্ণ teal ও নীল", category: "solid", colors: ["#0F766E", "#5EEAD4", "#F0FDFA", "#0284C7"] },
  { id: "forest-green", name: "Forest Green", description: "প্রকৃতির গভীর সবুজ", category: "solid", colors: ["#166534", "#86EFAC", "#F0FDF4", "#365314"] },
  { id: "sunset-orange", name: "Sunset Orange", description: "উষ্ণ কমলা আর সোনালি আলো", category: "solid", colors: ["#C2410C", "#FDBA74", "#FFF7ED", "#F59E0B"] },
  { id: "ice-blue", name: "Ice Blue", description: "স্বচ্ছ বরফ আর পাহাড়ি নীল", category: "solid", colors: ["#0369A1", "#BAE6FD", "#F0F9FF", "#64748B"] },
  { id: "magenta", name: "Magenta", description: "প্রাণবন্ত magenta ও বেগুনি", category: "solid", colors: ["#A21CAF", "#F0ABFC", "#FDF4FF", "#7E22CE"] },
  { id: "ocean-turquoise", name: "Ocean Turquoise", description: "শীতল ফিরোজা ও সমুদ্রের ঢেউ", category: "solid", colors: ["#0E7490", "#67E8F9", "#ECFEFF", "#0891B2"] },
  { id: "neon-green", name: "Neon Green", description: "বিদ্যুতের মতো উজ্জ্বল সবুজ", category: "solid", colors: ["#15803D", "#86EFAC", "#F0FDF4", "#65A30D"] },
  { id: "aurora", name: "Aurora", description: "মেরুজ্যোতির নীল ও বেগুনি", category: "solid", colors: ["#0E7490", "#A855F7", "#F0FDFA", "#2563EB"] },
  { id: "royal-velvet", name: "Royal Velvet", description: "গভীর jewel tones ও সোনালি আলো", category: "premium", colors: ["#4C1D95", "#C084FC", "#F5F3FF", "#B45309"] },
  { id: "pearl-gold", name: "Pearl & Gold", description: "মুক্তার উজ্জ্বলতা ও মৃদু সোনালি", category: "premium", colors: ["#9A6700", "#F5D76E", "#FFFDF2", "#B45309"] },
  { id: "emerald-silk", name: "Emerald Silk", description: "পান্না সবুজ ও স্বচ্ছ jade", category: "premium", colors: ["#065F46", "#6EE7B7", "#ECFDF5", "#A16207"] },
  { id: "neon-circuit", name: "Neon Circuit", description: "উজ্জ্বল cyan ও electric lime", category: "neon", colors: ["#0E7490", "#22D3EE", "#ECFCCB", "#65A30D"] },
  { id: "neon-flux", name: "Neon Flux", description: "রাতের পটভূমিতে magenta ও cyan", category: "neon", colors: ["#86198F", "#E879F9", "#F0FDFA", "#0891B2"] },
  { id: "neon-pulse", name: "Neon Pulse", description: "বৈদ্যুতিক নীল ও উজ্জ্বল গোলাপি", category: "neon", colors: ["#1D4ED8", "#38BDF8", "#FFF1F2", "#DB2777"] },
  { id: "glass-lagoon", name: "Glass Lagoon", description: "স্বচ্ছ কাচের মতো aqua ও নীল", category: "glass", colors: ["#0E7490", "#99F6E4", "#ECFEFF", "#2563EB"] },
  { id: "glass-orchid", name: "Glass Orchid", description: "হালকা বেগুনি কাচ ও coral accent", category: "glass", colors: ["#7E22CE", "#DDD6FE", "#FFF1F2", "#DB2777"] },
  { id: "glass-frost", name: "Glass Frost", description: "বরফ-নীল ও পরিষ্কার কাচের ছোঁয়া", category: "glass", colors: ["#0369A1", "#BAE6FD", "#F8FAFC", "#14B8A6"] },
  { id: "minimal-slate", name: "Minimal Slate", description: "সংযত slate ও পরিষ্কার সাদা", category: "minimal", colors: ["#475569", "#94A3B8", "#F8FAFC", "#0F766E"] },
  { id: "minimal-sage", name: "Minimal Sage", description: "নরম sage ও স্বচ্ছ mint", category: "minimal", colors: ["#4D7C0F", "#A3B18A", "#F7F9F4", "#0F766E"] },
  { id: "minimal-rose", name: "Minimal Rose", description: "সংযত rose ও হালকা grey", category: "minimal", colors: ["#9F1239", "#FDA4AF", "#FFF7F8", "#64748B"] },
  { id: "dark-graphite", name: "Graphite Night", description: "চারকোল, slate ও শীতল নীল", category: "dark", colors: ["#111827", "#64748B", "#E2E8F0", "#0E7490"] },
  { id: "dark-forest", name: "Dark Forest", description: "গভীর বন সবুজ ও jade আলো", category: "dark", colors: ["#052E16", "#15803D", "#DCFCE7", "#0F766E"] },
  { id: "dark-plum", name: "Dark Plum", description: "গাঢ় plum ও উজ্জ্বল rose", category: "dark", colors: ["#3B0764", "#A855F7", "#F5F3FF", "#BE185D"] },
] as const;

export type CustomShellPreset = { id: string; name: string; description: string; category: "custom"; colors: [string, string, string, string] };

const CUSTOM_PRESETS_KEY = "ssc-custom-shell-themes-v1";
const HEX_COLOR = /^#[\da-f]{6}$/i;

export const readCustomShellPresets = (): CustomShellPreset[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(CUSTOM_PRESETS_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item): item is CustomShellPreset =>
      typeof item === "object" && item !== null &&
      typeof (item as CustomShellPreset).id === "string" &&
      typeof (item as CustomShellPreset).name === "string" &&
      (item as CustomShellPreset).category === "custom" &&
      Array.isArray((item as CustomShellPreset).colors) &&
      (item as CustomShellPreset).colors.length === 4 &&
      (item as CustomShellPreset).colors.every((color) => typeof color === "string" && HEX_COLOR.test(color)),
    );
  } catch {
    return [];
  }
};

export const getAllShellPresets = () => [...SHELL_PRESETS, ...readCustomShellPresets()];

export const saveCustomShellPreset = (preset: CustomShellPreset): CustomShellPreset[] => {
  if (!preset.name.trim() || !preset.colors.every((color) => HEX_COLOR.test(color))) return readCustomShellPresets();
  const updated = [...readCustomShellPresets().filter((item) => item.id !== preset.id), { ...preset, name: preset.name.trim() }];
  try { localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(updated)); } catch { /* Keep the active theme usable if storage is unavailable. */ }
  return updated;
};

export const replaceCustomShellPresets = (presets: CustomShellPreset[]) => {
  const safe = presets.filter((preset) => preset.category === "custom" && preset.name.trim() && preset.colors.length === 4 && preset.colors.every((color) => HEX_COLOR.test(color)));
  try { localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(safe)); } catch { /* Keep the current device state. */ }
  return safe;
};

export const SHELL_COLOR_OPTIONS = {
  header: [
    { id: "palette", label: "Palette default", value: null, altValue: null },
    { id: "deep-blue", label: "Deep blue", value: "220 52% 18%", altValue: "197 80% 31%" }, { id: "forest", label: "Forest", value: "151 52% 24%", altValue: "178 59% 34%" },
    { id: "coral", label: "Coral", value: "344 52% 31%", altValue: "18 76% 48%" }, { id: "citrus", label: "Citrus", value: "99 53% 22%", altValue: "47 77% 37%" },
    { id: "arctic", label: "Arctic", value: "211 60% 24%", altValue: "192 76% 39%" }, { id: "meadow", label: "Meadow", value: "144 47% 24%", altValue: "331 50% 39%" },
    { id: "reef", label: "Reef", value: "186 66% 20%", altValue: "13 71% 43%" }, { id: "night", label: "Night", value: "226 42% 13%", altValue: "192 83% 34%" },
    { id: "berry", label: "Berry", value: "343 55% 25%", altValue: "159 50% 32%" }, { id: "jungle", label: "Jungle", value: "130 47% 19%", altValue: "34 71% 39%" },
  ],
  footer: [
    { id: "palette", label: "Palette default", value: null }, { id: "mist", label: "Sky mist", value: "204 45% 96%" }, { id: "leaf", label: "Leaf", value: "148 45% 94%" },
    { id: "rose", label: "Rose", value: "350 57% 96%" }, { id: "lemon", label: "Lemon", value: "52 77% 94%" }, { id: "ice", label: "Ice", value: "194 59% 95%" },
    { id: "petal", label: "Petal", value: "328 52% 96%" }, { id: "shell", label: "Shell", value: "24 68% 96%" }, { id: "night", label: "Night", value: "222 25% 12%" },
    { id: "mint", label: "Mint", value: "158 44% 94%" }, { id: "river", label: "River", value: "191 49% 93%" },
  ],
  screen: [
    { id: "palette", label: "Palette default", value: null }, { id: "sky", label: "Open sky", value: "204 42% 98%" }, { id: "mint", label: "Mint", value: "160 31% 97%" },
    { id: "blush", label: "Blush", value: "345 38% 98%" }, { id: "lime", label: "Lime", value: "74 40% 97%" }, { id: "frost", label: "Frost", value: "197 38% 98%" },
    { id: "meadow", label: "Meadow", value: "137 32% 97%" }, { id: "lagoon", label: "Lagoon", value: "180 33% 97%" }, { id: "deep", label: "Deep night", value: "225 28% 12%" },
    { id: "berry", label: "Berry", value: "342 32% 97%" }, { id: "field", label: "Field", value: "96 28% 96%" },
  ],
} as const;

export type ShellSettings = { preset: string; header: string; footer: string; screen: string };
const STORAGE_KEY = "ssc-shell-theme-v1";
export const DEFAULT_SHELL_SETTINGS: ShellSettings = { preset: "ocean", header: "palette", footer: "palette", screen: "palette" };

const isOption = (group: keyof typeof SHELL_COLOR_OPTIONS, value: unknown): value is string =>
  typeof value === "string" && SHELL_COLOR_OPTIONS[group].some((option) => option.id === value);

export const readShellSettings = (): ShellSettings => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (typeof parsed !== "object" || parsed === null) return DEFAULT_SHELL_SETTINGS;
    const saved = parsed as Record<string, unknown>;
    const preset = typeof saved.preset === "string" && getAllShellPresets().some((theme) => theme.id === saved.preset)
      ? saved.preset
      : DEFAULT_SHELL_SETTINGS.preset;
    return {
      preset,
      header: isOption("header", saved.header) ? saved.header : DEFAULT_SHELL_SETTINGS.header,
      footer: isOption("footer", saved.footer) ? saved.footer : DEFAULT_SHELL_SETTINGS.footer,
      screen: isOption("screen", saved.screen) ? saved.screen : DEFAULT_SHELL_SETTINGS.screen,
    };
  } catch {
    return DEFAULT_SHELL_SETTINGS;
  }
};

export const applyShellSettings = (settings: ShellSettings) => {
  const preset = getAllShellPresets().find((theme) => theme.id === settings.preset) ?? SHELL_PRESETS[0];
  const normalized: ShellSettings = {
    preset: preset.id,
    header: isOption("header", settings.header) ? settings.header : "palette",
    footer: isOption("footer", settings.footer) ? settings.footer : "palette",
    screen: isOption("screen", settings.screen) ? settings.screen : "palette",
  };
  if (typeof document !== "undefined") {
    document.documentElement.dataset.shellTheme = normalized.preset;
    document.documentElement.dataset.shellHeader = normalized.header;
    document.documentElement.dataset.shellFooter = normalized.footer;
    document.documentElement.dataset.shellScreen = normalized.screen;
    const headerOverride = SHELL_COLOR_OPTIONS.header.find((option) => option.id === normalized.header);
    const footerOverride = SHELL_COLOR_OPTIONS.footer.find((option) => option.id === normalized.footer);
    const screenOverride = SHELL_COLOR_OPTIONS.screen.find((option) => option.id === normalized.screen);
    document.documentElement.style.setProperty("--shell-header", headerOverride?.value ?? colorToHsl(preset.colors[0], 58, 20));
    document.documentElement.style.setProperty("--shell-header-alt", headerOverride?.altValue ?? colorToHsl(preset.colors[1], 66, 30));
    document.documentElement.style.setProperty("--shell-screen", screenOverride?.value ?? colorToHsl(preset.colors[2], 24, 98));
    document.documentElement.style.setProperty("--shell-footer", footerOverride?.value ?? colorToHsl(preset.colors[3], 40, 96));
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Theme changes remain active for this page even when storage is unavailable.
  }
  return normalized;
};

const colorToHsl = (hex: string, saturation: number, lightness: number): string => {
  const match = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  if (!match) return "220 30% 15%";
  const r = Number.parseInt(match[1] ?? "00", 16) / 255;
  const g = Number.parseInt(match[2] ?? "00", 16) / 255;
  const b = Number.parseInt(match[3] ?? "00", 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hue = 0;
  if (max !== min) {
    const delta = max - min;
    if (max === r) hue = (g - b) / delta + (g < b ? 6 : 0);
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue /= 6;
  }
  return `${Math.round(hue * 360)} ${saturation}% ${lightness}%`;
};

export const initializeShellTheme = () => applyShellSettings(readShellSettings());