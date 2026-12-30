import { useEffect, useRef, useState } from "react";
import { AlertCircle, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createElevenLabsAgentSession } from "@/lib/elevenLabsAgent";

type ConvaiElement = HTMLElement & {
  startConversation?: () => void;
  endConversation?: () => void;
};

let widgetScriptPromise: Promise<void> | null = null;

const ensureWidgetScript = async () => {
  if (customElements.get("elevenlabs-convai")) return;
  if (!widgetScriptPromise) {
    widgetScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://unpkg.com/@elevenlabs/convai-widget-embed";
      script.async = true;
      script.dataset.sscElevenlabsWidget = "true";
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("elevenlabs_widget_script_failed"));
      document.head.appendChild(script);
    }).catch((error) => {
      widgetScriptPromise = null;
      throw error;
    });
  }
  await widgetScriptPromise;
  await customElements.whenDefined("elevenlabs-convai");
};

const errorText = (code: string) => {
  switch (code) {
    case "login_required": return "Live API Agent ব্যবহার করতে প্রথমে account-এ sign in করো।";
    case "owner_only": return "এই Live API Agent এখন শুধু Super Admin পরীক্ষার জন্য খোলা। শিক্ষার্থীদের জন্য আলাদা নিরাপদ usage limit যোগ করতে হবে।";
    case "elevenlabs_api_key_not_configured": return "Supabase Edge Function Secrets-এ ELEVENLABS_API_KEY সেট করা নেই।";
    case "elevenlabs_api_key_rejected": return "ElevenLabs API key গ্রহণ করা হয়নি। Secret ও key permission যাচাই করতে হবে।";
    case "elevenlabs_rate_limited": return "ElevenLabs rate limit হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করো।";
    case "elevenlabs_widget_script_failed": return "ElevenLabs voice widget লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করো।";
    default: return "ElevenLabs Agent সংযোগ করা যায়নি। API key, Agent access ও deployment যাচাই করতে হবে।";
  }
};

export default function ElevenLabsLiveAgent({ onClose, voiceId, language }: { onClose: () => void; voiceId?: string; language?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<ConvaiElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const connect = async () => {
      try {
        setLoading(true);
        setError("");
        const signedUrl = await createElevenLabsAgentSession();
        await ensureWidgetScript();
        if (cancelled || !hostRef.current) return;

        const widget = document.createElement("elevenlabs-convai") as ConvaiElement;
        widget.setAttribute("signed-url", signedUrl);
        if (voiceId) widget.setAttribute("override-voice-id", voiceId);
        if (language) widget.setAttribute("override-language", language.startsWith("en") ? "en" : "bn");
        widget.setAttribute("variant", "expanded");
        widget.setAttribute("mobile-fullscreen", "true");
        widget.setAttribute("avatar-orb-color-1", "#2563eb");
        widget.setAttribute("avatar-orb-color-2", "#22d3ee");
        widget.setAttribute("bg-color", "#05080d");
        widget.setAttribute("text-color", "#f8fafc");
        widget.setAttribute("btn-color", "#0e7490");
        widget.setAttribute("btn-text-color", "#ffffff");
        widget.setAttribute("border-color", "#1e293b");
        widget.setAttribute("focus-color", "#22d3ee");
        widget.style.position = "absolute";
        widget.style.inset = "0";
        widget.style.width = "100%";
        widget.style.height = "100%";
        widget.style.setProperty("--elevenlabs-convai-widget-width", "min(100vw, 760px)");
        widget.style.setProperty("--elevenlabs-convai-widget-height", "100%");
        hostRef.current.replaceChildren(widget);
        widgetRef.current = widget;
        setLoading(false);
        window.requestAnimationFrame(() => {
          if (!cancelled) widget.startConversation?.();
        });
      } catch (cause) {
        if (cancelled) return;
        setError(errorText(cause instanceof Error ? cause.message : "unknown"));
        setLoading(false);
      }
    };
    void connect();
    return () => {
      cancelled = true;
      widgetRef.current?.endConversation?.();
      widgetRef.current?.remove();
      widgetRef.current = null;
      hostRef.current?.replaceChildren();
    };
  }, [attempt, voiceId, language]);

  return (
    <div className="fixed inset-0 z-[300] flex flex-col bg-[#05080d] text-white" role="dialog" aria-modal="true" aria-label="ElevenLabs Live Voice Agent">
      <header className="z-10 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#05080d] px-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold">SSC Master AI · Live API Agent</h2>
          <p className="text-[10px] text-white/55">ElevenLabs real-time voice and text</p>
        </div>
        <Button type="button" variant="ghost" size="icon" aria-label="Live Agent বন্ধ করো" onClick={onClose} className="h-9 w-9 rounded-full text-white hover:bg-white/10 hover:text-white">
          <X className="h-5 w-5" />
        </Button>
      </header>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div ref={hostRef} className="absolute inset-0 flex items-center justify-center" />
        {loading && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-[#05080d]">
            <div className="flex flex-col items-center gap-3 text-center">
              <LoaderCircle className="h-8 w-8 animate-spin text-cyan-300" />
              <p className="text-sm">ElevenLabs Agent সংযোগ হচ্ছে…</p>
            </div>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-[#05080d] p-6">
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/5 p-5 text-center">
              <AlertCircle className="mx-auto mb-3 h-7 w-7 text-amber-300" />
              <p className="text-sm leading-relaxed">{error}</p>
              <Button type="button" onClick={() => setAttempt((value) => value + 1)} className="mt-4">আবার চেষ্টা করো</Button>
            </div>
          </div>
        )}
      </div>
      <p className="shrink-0 border-t border-white/10 px-4 py-2 text-center text-[10px] text-white/50">
        Super Admin preview · SSC Master AI daily credits নয়; ElevenLabs account usage/plan প্রযোজ্য।
      </p>
    </div>
  );
}
