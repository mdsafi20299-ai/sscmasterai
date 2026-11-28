import { useMemo, useState } from "react";
import { ArrowLeft, Check, Search, SwatchBook } from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { applyShellSettings, readShellSettings, SHELL_COLOR_OPTIONS, SHELL_PRESETS } from "@/lib/shellTheme";

const ThemeStudioPage = () => {
  const navigate = useNavigate();
  const [settings, setSettings] = useState(readShellSettings);
  const [query, setQuery] = useState("");
  const visiblePresets = useMemo(() => {
    const term = query.trim().toLowerCase();
    return SHELL_PRESETS.filter((theme) => !term || `${theme.name} ${theme.description}`.toLowerCase().includes(term));
  }, [query]);

  const applyPreset = (preset: typeof SHELL_PRESETS[number]) => {
    setSettings(applyShellSettings({ preset: preset.id, header: preset.header, footer: preset.footer, screen: preset.screen }));
  };
  const updateSetting = (key: "header" | "footer" | "screen", value: string) => {
    setSettings((current) => applyShellSettings({ ...current, [key]: value }));
  };

  return (
    <AppLayout wide>
      <header className="header-dark px-5 pt-6 pb-5 flex items-center gap-3">
        <Button type="button" variant="ghost" size="icon" aria-label="Back" onClick={() => navigate(-1)} className="h-9 w-9 text-primary-foreground"><ArrowLeft /></Button>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-primary-foreground/70">চেহারা ও রং</p>
          <h1 className="text-xl font-bold text-primary-foreground">Theme Studio</h1>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-5 space-y-6">
        <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="theme-shell-preview overflow-hidden rounded-md border border-border" aria-label="Current theme preview">
            <div className="theme-shell-preview-header flex items-center justify-between px-4 py-3 text-sm font-bold text-primary-foreground">
              <span>SSC MASTER AI</span><SwatchBook className="h-4 w-4" />
            </div>
            <div className="theme-shell-preview-screen px-4 py-6">
              <p className="text-xs font-semibold text-muted-foreground">বর্তমান স্ক্রিন</p>
              <h2 className="mt-1 text-lg font-bold text-foreground">তোমার পছন্দের শেখার জায়গা</h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">প্রোফাইল · শেখার স্থান</p>
            </div>
            <div className="theme-shell-preview-footer flex items-center justify-center gap-2 px-4 py-3">
              <span className="h-2 w-2 rounded-full bg-primary" /><span className="h-2 w-2 rounded-full bg-muted-foreground/40" /><span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
            </div>
          </div>

          <section aria-label="Theme colors" className="space-y-3">
            {([
              ["header", "Header"], ["screen", "Screen"], ["footer", "Footer"],
            ] as const).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3 border-b border-border py-2">
                <span className="text-sm font-semibold text-foreground">{label}</span>
                <Select value={settings[key]} onValueChange={(value) => updateSetting(key, value)}>
                  <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SHELL_COLOR_OPTIONS[key].map((option) => <SelectItem key={option.id} value={option.id}>{option.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">রঙের পছন্দ এই ডিভাইসেই সেভ থাকে।</p>
          </section>
        </section>

        <section aria-label="Theme presets" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-foreground">রঙের থিম</h2>
              <p className="text-sm text-muted-foreground">{SHELL_PRESETS.length}টি palette</p>
            </div>
            <label className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="থিম খুঁজো" className="pl-9" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {visiblePresets.map((theme) => {
              const active = settings.preset === theme.id;
              return (
                <article key={theme.id} className={`overflow-hidden rounded-md border ${active ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
                  <div className="theme-palette-swatches grid grid-cols-4 gap-1 p-2" data-theme-palette={theme.id} aria-hidden="true">
                    <span /><span /><span /><span />
                  </div>
                  <div className="px-3 pb-3 pt-1">
                    <h3 className="text-sm font-bold text-foreground">{theme.name}</h3>
                    <p className="mt-1 min-h-9 text-xs leading-relaxed text-muted-foreground">{theme.description}</p>
                    <Button type="button" variant={active ? "default" : "outline"} size="sm" onClick={() => applyPreset(theme)} className="mt-3 w-full">
                      {active ? <><Check className="h-4 w-4" /> চালু</> : "থিম ব্যবহার"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
          {visiblePresets.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">এই নামে কোনো থিম নেই।</p>}
        </section>
      </main>
    </AppLayout>
  );
};

export default ThemeStudioPage;