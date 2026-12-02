import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowLeft, Check, Heart, Paintbrush, RotateCcw, Save, Search, SwatchBook, Trash2, Undo2, Sun, Moon, Sparkles, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import FancyToggle from "@/components/FancyToggle";
import { useColorMode } from "@/hooks/useColorMode";
import { DEFAULT_UI_CUSTOMIZATION, parseUICustomization, readUICustomization, saveUICustomization, type UICustomization } from "@/lib/uiCustomization";
import {
  applyShellSettings,
  DEFAULT_SHELL_SETTINGS,
  readCustomShellPresets,
  readShellSettings,
  replaceCustomShellPresets,
  saveCustomShellPreset,
  SHELL_COLOR_OPTIONS,
  SHELL_PRESETS,
  THEME_CATEGORIES,
  type CustomShellPreset,
  type ShellSettings,
  type ThemePaletteCategory,
} from "@/lib/shellTheme";

type ThemePreset = (typeof SHELL_PRESETS)[number] | CustomShellPreset;
type ThemeSnapshot = { settings: ShellSettings; favorites: string[]; customPresets: CustomShellPreset[] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isCustomPreset = (value: unknown): value is CustomShellPreset => {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string" || value.category !== "custom" || !Array.isArray(value.colors) || value.colors.length !== 4) return false;
  return value.colors.every((color) => typeof color === "string" && /^#[\da-f]{6}$/i.test(color));
};

const readFavoriteIds = (key: string) => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(saved) ? saved.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
};

const ThemeStudioPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { colorMode, setColorMode } = useColorMode();
  const [settings, setSettings] = useState(readShellSettings);
  const [customization, setCustomization] = useState(readUICustomization);
  const [customPresets, setCustomPresets] = useState(readCustomShellPresets);
  const [favorites, setFavorites] = useState(() => readFavoriteIds(`ssc-theme-favorites:${user?.id ?? "device"}`));
  const [history, setHistory] = useState<ShellSettings[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ThemePaletteCategory>("all");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<ThemePreset | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [saveMessage, setSaveMessage] = useState("এই ডিভাইসে সেভ আছে");
  const [customName, setCustomName] = useState("");
  const [customColors, setCustomColors] = useState<[string, string, string, string]>(["#0E7490", "#67E8F9", "#ECFEFF", "#0891B2"]);

  const favoriteKey = `ssc-theme-favorites:${user?.id ?? "device"}`;

  useEffect(() => {
    setFavorites(readFavoriteIds(favoriteKey));
  }, [favoriteKey]);

  useEffect(() => {
    if (!user?.id) {
      setCloudReady(true);
      return;
    }
    let active = true;
    setCloudReady(false);
    void supabase.from("profiles").select("preferences").eq("user_id", user.id).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      if (!error && isRecord(data?.preferences) && isRecord(data.preferences.themeStudio)) {
        const remote = data.preferences.themeStudio;
        const remoteCustom = Array.isArray(remote.customPresets) ? remote.customPresets.filter(isCustomPreset) : [];
        replaceCustomShellPresets(remoteCustom);
        setCustomPresets(remoteCustom);
        const remoteFavorites = Array.isArray(remote.favorites) ? remote.favorites.filter((item): item is string => typeof item === "string") : [];
        setFavorites(remoteFavorites);
        try { localStorage.setItem(favoriteKey, JSON.stringify(remoteFavorites)); } catch { /* Device cache is optional. */ }
        if (isRecord(remote.settings)) {
          const local = readShellSettings();
          const next = applyShellSettings({
            preset: typeof remote.settings.preset === "string" ? remote.settings.preset : local.preset,
            header: typeof remote.settings.header === "string" ? remote.settings.header : local.header,
            footer: typeof remote.settings.footer === "string" ? remote.settings.footer : local.footer,
            screen: typeof remote.settings.screen === "string" ? remote.settings.screen : local.screen,
          });
          setSettings(next);
        }
      }
      if (!error && isRecord(data?.preferences) && data.preferences.uiCustomization) {
        setCustomization(saveUICustomization(data.preferences.uiCustomization));
      }
      setCloudReady(true);
    });
    return () => { active = false; };
  }, [favoriteKey, user?.id]);

  const snapshot = useMemo<ThemeSnapshot>(() => ({ settings, favorites, customPresets }), [settings, favorites, customPresets]);

  const saveThemeSnapshot = useCallback(async (target: ThemeSnapshot = snapshot) => {
    if (!user?.id) {
      setSaveMessage("এই ডিভাইসে সেভ আছে");
      return;
    }
    setSaveMessage("সংরক্ষণ হচ্ছে…");
    const { data, error } = await supabase.from("profiles").select("preferences").eq("user_id", user.id).maybeSingle();
    if (error) {
      setSaveMessage("এই ডিভাইসে সেভ আছে");
      toast({ title: "ক্লাউডে সেভ হয়নি", description: "থিমটি ডিভাইসে রাখা হয়েছে; আবার চেষ্টা করো।", variant: "destructive" });
      return;
    }
    const preferences = isRecord(data?.preferences) ? data.preferences : {};
    const { error: updateError } = await supabase.from("profiles").update({ preferences: { ...preferences, themeStudio: target, uiCustomization: customization } }).eq("user_id", user.id);
    if (updateError) {
      setSaveMessage("এই ডিভাইসে সেভ আছে");
      toast({ title: "ক্লাউডে সেভ হয়নি", description: "থিমটি ডিভাইসে রাখা হয়েছে; আবার চেষ্টা করো।", variant: "destructive" });
    } else {
      setSaveMessage("অ্যাকাউন্টে সেভ আছে");
    }
  }, [customization, snapshot, toast, user?.id]);

  useEffect(() => {
    replaceCustomShellPresets(customPresets);
    try { localStorage.setItem(favoriteKey, JSON.stringify(favorites)); } catch { /* Device cache is optional. */ }
    if (!user?.id || !cloudReady) return;
    setSaveMessage("সংরক্ষণ হচ্ছে…");
    const timer = window.setTimeout(() => { void saveThemeSnapshot(snapshot); }, 500);
    return () => window.clearTimeout(timer);
  }, [cloudReady, customPresets, favorites, favoriteKey, saveThemeSnapshot, settings, snapshot, user?.id]);

  const allThemes = useMemo<ThemePreset[]>(() => [...SHELL_PRESETS, ...customPresets], [customPresets]);
  const visiblePresets = useMemo(() => {
    const term = query.trim().toLowerCase();
    return allThemes.filter((theme) => {
      const label = THEME_CATEGORIES.find((option) => option.id === theme.category)?.label ?? "";
      const matchesCategory = category === "all" || theme.category === category;
      const matchesSearch = !term || `${theme.name} ${theme.description} ${label}`.toLowerCase().includes(term);
      const matchesFavorite = !favoriteOnly || favorites.includes(theme.id);
      return matchesCategory && matchesSearch && matchesFavorite;
    });
  }, [allThemes, category, favoriteOnly, favorites, query]);

  const commitSettings = (next: ShellSettings) => {
    setHistory((current) => [...current.slice(-9), settings]);
    setSettings(applyShellSettings(next));
  };

  const applyPreset = (preset: ThemePreset) => {
    commitSettings({ preset: preset.id, header: "palette", footer: "palette", screen: "palette" });
    setPreviewTheme(preset);
    toast({ title: `${preset.name} পুরো অ্যাপে চালু হয়েছে` });
  };

  const toggleFavorite = (id: string) => {
    setFavorites((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]);
  };

  const saveCustomTheme = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customName.trim()) return;
    const theme: CustomShellPreset = {
      id: `custom-${crypto.randomUUID()}`,
      name: customName.trim(),
      description: "তোমার তৈরি palette",
      category: "custom",
      colors: customColors,
    };
    const updated = saveCustomShellPreset(theme);
    setCustomPresets(updated);
    setCustomName("");
    applyPreset(theme);
  };

  const removeCustomTheme = (preset: CustomShellPreset) => {
    const updated = customPresets.filter((theme) => theme.id !== preset.id);
    setCustomPresets(replaceCustomShellPresets(updated));
    setFavorites((current) => current.filter((id) => id !== preset.id));
    if (settings.preset === preset.id) commitSettings(DEFAULT_SHELL_SETTINGS);
  };

  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setSettings(applyShellSettings(previous));
    setHistory((current) => current.slice(0, -1));
  };

  const updateCustomization = <K extends keyof UICustomization>(key: K, value: UICustomization[K]) => {
    const next = parseUICustomization({ ...customization, [key]: value });
    setCustomization(next);
    saveUICustomization(next);
  };

  const reset = () => {
    commitSettings(DEFAULT_SHELL_SETTINGS);
    setCustomization(DEFAULT_UI_CUSTOMIZATION);
    saveUICustomization(DEFAULT_UI_CUSTOMIZATION);
    setColorMode("dark");
  };

  return (
    <AppLayout wide>
      <header className="header-dark px-5 pt-6 pb-5 flex items-center gap-3">
        <Button type="button" variant="ghost" size="icon" aria-label="ফিরে যাও" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-primary-foreground/70">চেহারা ও রং</p>
          <h1 className="text-xl font-bold text-primary-foreground">UI Change</h1>
        </div>
        <Button type="button" variant="secondary" size="icon" aria-label="Undo" title="Undo" onClick={undo} disabled={history.length === 0}><Undo2 className="h-4 w-4" /></Button>
        <Button type="button" variant="secondary" size="icon" aria-label="Reset UI settings" title="Reset UI settings" onClick={reset}><RotateCcw className="h-4 w-4" /></Button>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-5 space-y-7">
        <section className="space-y-4 border-b border-border pb-6" aria-label="UI Change settings">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-lg font-bold text-foreground">চ্যাট ও স্ক্রিন</h2><p className="text-xs text-muted-foreground">পছন্দগুলো এই ডিভাইসে এবং সাইন ইন করা অ্যাকাউন্টে রাখা হয়।</p></div>
            <div className="flex gap-2" role="group" aria-label="Color mode">
              <Button type="button" size="sm" variant={colorMode === "dark" ? "default" : "outline"} aria-pressed={colorMode === "dark"} onClick={() => setColorMode("dark")}><Moon className="mr-1.5 h-4 w-4" />Dark</Button>
              <Button type="button" size="sm" variant={colorMode === "light" ? "default" : "outline"} aria-pressed={colorMode === "light"} onClick={() => setColorMode("light")}><Sun className="mr-1.5 h-4 w-4" />Light</Button>
            </div>
          </div>
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {([
              ["chatBackground", "Chat background", [["default", "Default"], ["soft", "Soft"]]],
              ["bubbleStyle", "Chat bubble", [["clean", "Clean"], ["outlined", "Outlined"], ["soft", "Soft"]]],
              ["fontFamily", "Font style", [["app", "App font"], ["serif", "Serif"], ["mono", "Mono"]]],
              ["fontSize", "Font size", [["small", "Small"], ["medium", "Medium"], ["large", "Large"]]],
              ["messageSpacing", "Message spacing", [["compact", "Compact"], ["standard", "Standard"], ["relaxed", "Relaxed"]]],
              ["askBarSize", "Ask Bar size", [["compact", "Compact"], ["standard", "Standard"]]],
              ["headerStyle", "Header", [["standard", "Standard"], ["minimal", "Minimal"]]],
              ["navigationStyle", "Navigation", [["standard", "Standard"], ["compact", "Compact"]]],
              ["layout", "Layout", [["standard", "Standard"], ["wide", "Wide"]]],
            ] as const).map(([key, label, options]) => (
              <label key={key} className="flex items-center justify-between gap-3 border-b border-border/70 py-2 text-xs font-medium text-foreground">
                <span>{label}</span>
                <Select value={customization[key]} onValueChange={(value) => updateCustomization(key, value as UICustomization[typeof key])}>
                  <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>{options.map(([value, name]) => <SelectItem key={value} value={value}>{name}</SelectItem>)}</SelectContent>
                </Select>
              </label>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 border-b border-border py-2"><span className="flex items-center gap-2 text-xs font-medium text-foreground"><Sparkles className="h-4 w-4 text-primary" />3D motion</span><FancyToggle value={customization.motion3d} onChange={(value) => updateCustomization("motion3d", value)} /></div>
            <div className="flex items-center justify-between gap-3 border-b border-border py-2"><span className="flex items-center gap-2 text-xs font-medium text-foreground"><Zap className="h-4 w-4 text-primary" />RGB light</span><FancyToggle value={customization.rgbLight} onChange={(value) => updateCustomization("rgbLight", value)} /></div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="theme-shell-preview overflow-hidden rounded-md border border-border" aria-label="Current theme preview">
            <div className="theme-shell-preview-header flex items-center justify-between px-4 py-3 text-sm font-bold text-primary-foreground"><span>SSC MASTER AI</span><SwatchBook className="h-4 w-4" /></div>
            <div className="theme-shell-preview-screen px-4 py-6">
              <p className="text-xs font-semibold text-muted-foreground">বর্তমান স্ক্রিন</p>
              <h2 className="mt-1 text-lg font-bold text-foreground">তোমার পছন্দের শেখার জায়গা</h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">প্রোফাইল · শেখার স্থান</p>
            </div>
            <div className="theme-shell-preview-footer flex items-center justify-center gap-2 px-4 py-3"><span className="h-2 w-2 rounded-full bg-primary" /><span className="h-2 w-2 rounded-full bg-muted-foreground/40" /><span className="h-2 w-2 rounded-full bg-muted-foreground/40" /></div>
          </div>

          <section aria-label="Separate theme controls" className="space-y-3">
            {([ ["header", "Header"], ["screen", "Screen"], ["footer", "Footer"] ] as const).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3 border-b border-border py-2">
                <span className="text-sm font-semibold text-foreground">{label}</span>
                <Select value={settings[key]} onValueChange={(value) => commitSettings({ ...settings, [key]: value })}>
                  <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>{SHELL_COLOR_OPTIONS[key].map((option) => <SelectItem key={option.id} value={option.id}>{option.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
            <div className="flex items-center justify-between gap-2 pt-2">
              <p className="text-xs text-muted-foreground">{saveMessage}</p>
              <Button type="button" size="sm" variant="outline" className="gap-2" onClick={() => { void saveThemeSnapshot(snapshot); }}><Save className="h-4 w-4" />Save theme</Button>
            </div>
          </section>
        </section>

        {previewTheme && (
          <section className="flex flex-wrap items-center gap-3 border-y border-border py-3" aria-label="Theme preview">
            <div className="theme-palette-swatches grid w-32 grid-cols-4 gap-1 p-1" style={{ "--swatch-1": previewTheme.colors[0], "--swatch-2": previewTheme.colors[1], "--swatch-3": previewTheme.colors[2], "--swatch-4": previewTheme.colors[3] } as CSSProperties} aria-hidden="true"><span /><span /><span /><span /></div>
            <div className="min-w-0 flex-1"><p className="text-sm font-bold text-foreground">Preview · {previewTheme.name}</p><p className="text-xs text-muted-foreground">{previewTheme.colors.join(" · ")}</p></div>
            <Button type="button" size="sm" onClick={() => applyPreset(previewTheme)}>Apply All</Button>
          </section>
        )}

        <section aria-label="Theme presets" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-lg font-bold text-foreground">রঙের থিম</h2><p className="text-sm text-muted-foreground">{allThemes.length}টি palette · {saveMessage}</p></div>
            <div className="flex w-full gap-2 sm:w-auto">
              <label className="relative min-w-0 flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="থিম খুঁজো" className="pl-9" />
              </label>
              <Button type="button" variant={favoriteOnly ? "default" : "outline"} size="icon" aria-label="Favorites only" aria-pressed={favoriteOnly} onClick={() => setFavoriteOnly((value) => !value)}><Heart className="h-4 w-4" /></Button>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide" role="group" aria-label="Palette category">
            {THEME_CATEGORIES.map((option) => (
              <Button key={option.id} type="button" size="sm" variant={category === option.id ? "default" : "outline"} aria-pressed={category === option.id} onClick={() => setCategory(option.id)} className="shrink-0">{option.label}</Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {visiblePresets.map((theme) => {
              const active = settings.preset === theme.id;
              const favorite = favorites.includes(theme.id);
              const swatchStyle = { "--swatch-1": theme.colors[0], "--swatch-2": theme.colors[1], "--swatch-3": theme.colors[2], "--swatch-4": theme.colors[3] } as CSSProperties;
              return (
                <article key={theme.id} className={`overflow-hidden rounded-md border ${active ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
                  <div className="theme-palette-swatches grid grid-cols-4 gap-1 p-2" style={swatchStyle} aria-hidden="true"><span /><span /><span /><span /></div>
                  <div className="px-3 pb-3 pt-1">
                    <div className="flex items-start gap-1"><div className="min-w-0 flex-1"><h3 className="text-sm font-bold text-foreground">{theme.name}</h3><p className="mt-1 min-h-9 text-xs leading-relaxed text-muted-foreground">{THEME_CATEGORIES.find((option) => option.id === theme.category)?.label} · {theme.description}</p></div>
                      <Button type="button" variant="ghost" size="icon" aria-label={`${favorite ? "Remove" : "Add"} ${theme.name} favorite`} aria-pressed={favorite} onClick={() => toggleFavorite(theme.id)} className="h-8 w-8 shrink-0"><Heart className={`h-4 w-4 ${favorite ? "fill-current text-primary" : "text-muted-foreground"}`} /></Button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-1.5 gap-y-1" aria-label={`${theme.name} colors`}>{theme.colors.map((color) => <span key={color} className="font-mono text-[9px] text-muted-foreground">{color}</span>)}</div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => setPreviewTheme(theme)}>Preview</Button>
                      <Button type="button" variant={active ? "default" : "outline"} size="sm" onClick={() => applyPreset(theme)}>{active ? <><Check className="h-4 w-4" />On</> : "Apply"}</Button>
                    </div>
                    {theme.category === "custom" && <Button type="button" variant="ghost" size="sm" className="mt-1 w-full text-destructive" onClick={() => removeCustomTheme(theme)}><Trash2 className="h-4 w-4" />Delete</Button>}
                  </div>
                </article>
              );
            })}
          </div>
          {visiblePresets.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">এই খোঁজে কোনো palette নেই।</p>}
        </section>

        <section className="border-t border-border pt-5" aria-label="Custom theme builder">
          <div className="mb-3 flex items-center gap-2"><Paintbrush className="h-5 w-5 text-primary" /><h2 className="text-lg font-bold text-foreground">নিজস্ব থিম তৈরি করো</h2></div>
          <form onSubmit={saveCustomTheme} className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Input value={customName} onChange={(event) => setCustomName(event.target.value)} placeholder="থিমের নাম" aria-label="Custom theme name" maxLength={40} required />
            <div className="grid grid-cols-4 gap-2 sm:col-span-2">
              {(["Header", "Accent", "Screen", "Footer"] as const).map((label, index) => (
                <label key={label} className="min-w-0 text-xs font-medium text-muted-foreground">{label}<Input type="color" value={customColors[index]} aria-label={`${label} color`} className="mt-1 h-10 w-full cursor-pointer p-1" onChange={(event) => setCustomColors((current) => current.map((color, colorIndex) => colorIndex === index ? event.target.value : color) as [string, string, string, string])} /></label>
              ))}
            </div>
            <Button type="submit" className="gap-2 sm:col-span-2 sm:justify-self-start"><Paintbrush className="h-4 w-4" />Save & Apply All</Button>
          </form>
          {!user?.id && <p className="mt-2 text-xs text-muted-foreground">অ্যাকাউন্টে সাইন ইন না করলে থিমটি এই ডিভাইসে থাকবে।</p>}
        </section>
      </main>
    </AppLayout>
  );
};

export default ThemeStudioPage;