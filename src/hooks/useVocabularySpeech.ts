import { useCallback, useEffect, useRef, useState } from "react";
import { getAiSettings, speak, speakSmart, stopSpeaking } from "@/lib/aiAssistant";
import { vocabularySpeechParts } from "@/lib/vocabularySpeech";

export function useVocabularySpeech() {
  const [active, setActive] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const generation = useRef(0);
  const pendingCancel = useRef<(() => void) | null>(null);
  const stop = useCallback(() => {
    generation.current++; pendingCancel.current?.(); pendingCancel.current = null;
    stopSpeaking(); setActive(null); setStatus("idle");
  }, []);
  useEffect(() => () => { generation.current++; pendingCancel.current?.(); stopSpeaking(); }, []);
  const play = useCallback(async (id: string, word: string, meaning: string) => {
    if (active === id) { stop(); return; }
    const token = ++generation.current;
    pendingCancel.current?.(); stopSpeaking();
    setActive(id); setStatus("loading");
    try {
      for (const part of vocabularySpeechParts(word, meaning)) {
        if (token !== generation.current) return;
        await new Promise<void>((resolve, reject) => {
          let settled = false;
          let fallbackStarted = false;
          const timeout = window.setTimeout(() => finish(new Error("speech_timeout")), 30000);
          const finish = (error?: Error) => {
            if (settled) return;
            settled = true; window.clearTimeout(timeout); pendingCancel.current = null;
            if (error) reject(error); else resolve();
          };
          pendingCancel.current = () => finish();
          const settings = { ...getAiSettings(), voiceLanguage: part.lang, voicePersonaId: undefined, voiceSpeed: 0.9, voiceVolume: 1 };
          const callbacks = { onStart: () => { if (token === generation.current) setStatus("playing"); }, onEnd: () => finish(), onUnavailable: () => finish(new Error("speech_unavailable")) };
          const fallback = () => {
            if (fallbackStarted || settled || token !== generation.current) return;
            fallbackStarted = true;
            void speakSmart(part.text, settings, callbacks).then((provider) => { if (provider === "off") finish(new Error("speech_unavailable")); }).catch(() => finish(new Error("speech_unavailable")));
          };
          const device = speak(part.text, settings, { onStart: callbacks.onStart, onEnd: callbacks.onEnd, onUnavailable: fallback });
          if (!device) fallback();
        });
      }
      if (token === generation.current) { setActive(null); setStatus("idle"); }
    } catch {
      if (token === generation.current) { stopSpeaking(); setStatus("error"); }
    }
  }, [active, stop]);
  return { active, status, play, stop };
}
