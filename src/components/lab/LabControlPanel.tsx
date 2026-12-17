import { Captions, CaptionsOff, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VOICE_SPEEDS, type LabSettings, type LabStyle } from "@/lib/labControls";

const STYLES: Array<{ id: LabStyle; label: string; note: string }> = [
  { id: "2d", label: "2D", note: "সমতল ছবি, স্থির দৃশ্য ও লেবেল" },
  { id: "3d", label: "3D", note: "ঘুরিয়ে ও জুম করে দেখো" },
  { id: "4d", label: "4D", note: "চলমান ক্যামেরা ও পরিবেশ (দৃশ্য ও শব্দের উপস্থাপনা)" },
];

/** Control panel under the animation: narration speed and volume, visual style, captions. Every control changes the scene or the voice. */
export default function LabControlPanel({ settings, onChange, narrating, narrationAvailable, onToggleNarration }: {
  settings: LabSettings; onChange: (next: LabSettings) => void;
  narrating: boolean; narrationAvailable: boolean; onToggleNarration: () => void;
}) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4" aria-label="Control Panel">
      <div className="rounded-lg border border-border bg-card p-4">
        <h2 className="text-sm font-bold text-foreground">Control Panel</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="flex items-center justify-between text-xs font-semibold text-foreground"><span>Visual Style</span><span className="text-muted-foreground">{STYLES.find((item) => item.id === settings.style)?.note}</span></p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Visual Style">
              {STYLES.map((item) => <Button key={item.id} type="button" variant={settings.style === item.id ? "default" : "outline"} aria-pressed={settings.style === item.id} onClick={() => onChange({ ...settings, style: item.id })}>{item.label}</Button>)}
            </div>
          </div>
          <div>
            <p className="flex items-center justify-between text-xs font-semibold text-foreground"><span>Voice Speed</span><span>{settings.voiceSpeed}x</span></p>
            <div className="mt-2 grid grid-cols-6 gap-1" role="group" aria-label="Voice Speed">
              {VOICE_SPEEDS.map((speed) => <Button key={speed} type="button" size="sm" variant={settings.voiceSpeed === speed ? "default" : "outline"} aria-pressed={settings.voiceSpeed === speed} onClick={() => onChange({ ...settings, voiceSpeed: speed })} className="px-0 text-[11px]">{speed}x</Button>)}
            </div>
          </div>
          <label className="block">
            <span className="flex items-center justify-between text-xs font-semibold text-foreground"><span>Sound Volume</span><span>{settings.volume}%</span></span>
            <input type="range" min={0} max={100} step={5} value={settings.volume} onChange={(event) => onChange({ ...settings, volume: Number(event.target.value) })} aria-label="Sound Volume" className="mt-3 w-full accent-primary" />
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <Button type="button" variant={narrating ? "default" : "outline"} aria-pressed={narrating} disabled={!narrationAvailable} onClick={onToggleNarration}>
              {narrating ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}{narrating ? "Narration ON" : "Narration OFF"}
            </Button>
            <Button type="button" variant={settings.captions ? "default" : "outline"} aria-pressed={settings.captions} onClick={() => onChange({ ...settings, captions: !settings.captions })}>
              {settings.captions ? <Captions className="h-4 w-4" /> : <CaptionsOff className="h-4 w-4" />}{settings.captions ? "Captions ON" : "Captions OFF"}
            </Button>
          </div>
        </div>
        {!narrationAvailable && <p className="mt-3 text-xs text-muted-foreground">এই ডিভাইসে কণ্ঠে পড়ে শোনানোর ব্যবস্থা নেই; Captions দিয়ে ব্যাখ্যা পড়ো।</p>}
      </div>
    </section>
  );
}
