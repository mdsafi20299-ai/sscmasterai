export const SHELL_PRESETS = [
  { id: "ocean", name: "Ocean Current", description: "Deep blue, clear sky and cyan", header: "deep-blue", footer: "mist", screen: "sky" },
  { id: "forest", name: "Forest Canopy", description: "Leaf green with cool water", header: "forest", footer: "leaf", screen: "mint" },
  { id: "sunset", name: "Sunset Field", description: "Coral, rose and evening blue", header: "coral", footer: "rose", screen: "blush" },
  { id: "citrus", name: "Citrus Garden", description: "Fresh lime and soft yellow", header: "citrus", footer: "lemon", screen: "lime" },
  { id: "arctic", name: "Arctic Glass", description: "Glacier blue with a crisp navy", header: "arctic", footer: "ice", screen: "frost" },
  { id: "meadow", name: "Meadow Bloom", description: "Wildflower pink and living green", header: "meadow", footer: "petal", screen: "meadow" },
  { id: "coral-reef", name: "Coral Reef", description: "Reef teal with warm coral", header: "reef", footer: "shell", screen: "lagoon" },
  { id: "night-sky", name: "Night Sky", description: "Night blue with electric cyan", header: "night", footer: "night", screen: "deep" },
  { id: "berry", name: "Berry Pop", description: "Berry red with mint highlights", header: "berry", footer: "mint", screen: "berry" },
  { id: "wildlife", name: "Wildlife Atlas", description: "Jungle green, amber and river blue", header: "jungle", footer: "river", screen: "field" },
] as const;

export const SHELL_COLOR_OPTIONS = {
  header: [
    { id: "deep-blue", label: "Deep blue" }, { id: "forest", label: "Forest" }, { id: "coral", label: "Coral" },
    { id: "citrus", label: "Citrus" }, { id: "arctic", label: "Arctic" }, { id: "meadow", label: "Meadow" },
    { id: "reef", label: "Reef" }, { id: "night", label: "Night" }, { id: "berry", label: "Berry" }, { id: "jungle", label: "Jungle" },
  ],
  footer: [
    { id: "mist", label: "Sky mist" }, { id: "leaf", label: "Leaf" }, { id: "rose", label: "Rose" },
    { id: "lemon", label: "Lemon" }, { id: "ice", label: "Ice" }, { id: "petal", label: "Petal" },
    { id: "shell", label: "Shell" }, { id: "night", label: "Night" }, { id: "mint", label: "Mint" }, { id: "river", label: "River" },
  ],
  screen: [
    { id: "sky", label: "Open sky" }, { id: "mint", label: "Mint" }, { id: "blush", label: "Blush" },
    { id: "lime", label: "Lime" }, { id: "frost", label: "Frost" }, { id: "meadow", label: "Meadow" },
    { id: "lagoon", label: "Lagoon" }, { id: "deep", label: "Deep night" }, { id: "berry", label: "Berry" }, { id: "field", label: "Field" },
  ],
} as const;

type ShellSettings = { preset: string; header: string; footer: string; screen: string };
const STORAGE_KEY = "ssc-shell-theme-v1";
const DEFAULT_SETTINGS: ShellSettings = { preset: "ocean", header: "deep-blue", footer: "mist", screen: "sky" };

const isOption = (group: keyof typeof SHELL_COLOR_OPTIONS, value: unknown): value is string =>
  typeof value === "string" && SHELL_COLOR_OPTIONS[group].some((option) => option.id === value);

export const readShellSettings = (): ShellSettings => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (typeof parsed !== "object" || parsed === null) return DEFAULT_SETTINGS;
    const saved = parsed as Record<string, unknown>;
    const preset = typeof saved.preset === "string" && SHELL_PRESETS.some((theme) => theme.id === saved.preset)
      ? saved.preset
      : DEFAULT_SETTINGS.preset;
    return {
      preset,
      header: isOption("header", saved.header) ? saved.header : DEFAULT_SETTINGS.header,
      footer: isOption("footer", saved.footer) ? saved.footer : DEFAULT_SETTINGS.footer,
      screen: isOption("screen", saved.screen) ? saved.screen : DEFAULT_SETTINGS.screen,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const applyShellSettings = (settings: ShellSettings) => {
  const preset = SHELL_PRESETS.find((theme) => theme.id === settings.preset) ?? SHELL_PRESETS[0];
  const normalized: ShellSettings = {
    preset: preset.id,
    header: isOption("header", settings.header) ? settings.header : preset.header,
    footer: isOption("footer", settings.footer) ? settings.footer : preset.footer,
    screen: isOption("screen", settings.screen) ? settings.screen : preset.screen,
  };
  if (typeof document !== "undefined") {
    document.documentElement.dataset.shellTheme = normalized.preset;
    document.documentElement.dataset.shellHeader = normalized.header;
    document.documentElement.dataset.shellFooter = normalized.footer;
    document.documentElement.dataset.shellScreen = normalized.screen;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Theme changes remain active for this page even when storage is unavailable.
  }
  return normalized;
};

export const initializeShellTheme = () => applyShellSettings(readShellSettings());