export type ChatSpeechGender = "male" | "female";

const CHAT_SPEECH_GENDER_KEY = "ssc-chat-speech-gender-v1";
const preferenceKey = (sessionId?: string) => sessionId ? `${CHAT_SPEECH_GENDER_KEY}:${sessionId}` : CHAT_SPEECH_GENDER_KEY;

export function loadChatSpeechGender(sessionId?: string): ChatSpeechGender | null {
  try {
    const value = localStorage.getItem(preferenceKey(sessionId));
    return value === "male" || value === "female" ? value : null;
  } catch {
    return null;
  }
}

export function saveChatSpeechGender(gender: ChatSpeechGender, sessionId?: string): void {
  try {
    localStorage.setItem(preferenceKey(sessionId), gender);
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("ssc-chat-speech-gender-changed", { detail: { sessionId: sessionId ?? null } }));
  } catch {
    // Private browsing may disable storage; the current selection still works.
  }
}

/** Keep the original words and split only at Bengali/Latin script boundaries. */
export function splitChatSpeechSegments(input: string): Array<{ text: string; language: "bn-BD" | "en-US" }> {
  const clean = input
    .replace(/```[\s\S]*?```/g, " কোড ব্লক ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`~>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);

  const segments: Array<{ text: string; language: "bn-BD" | "en-US" }> = [];
  let current = "";
  let currentLanguage: "bn-BD" | "en-US" | null = null;

  const flush = () => {
    const text = current.trim();
    if (text) segments.push({ text, language: currentLanguage ?? "bn-BD" });
    current = "";
  };

  for (const character of clean) {
    const code = character.codePointAt(0) ?? 0;
    const language = code >= 0x0980 && code <= 0x09ff
      ? "bn-BD"
      : /[A-Za-z]/.test(character)
        ? "en-US"
        : currentLanguage ?? "bn-BD";

    if (currentLanguage && language !== currentLanguage && /[A-Za-z\u0980-\u09FF]/.test(character)) {
      flush();
    }
    currentLanguage = language;
    current += character;
  }
  flush();
  return segments;
}
