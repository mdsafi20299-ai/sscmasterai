import type { ChatSession } from "@/lib/chatHistory";

export const VOICE_CHAT_PREFIX = "🎙️ Voice ·";

export const voiceConversationTitle = (title: string) => {
  const cleaned = title.trim() || "নতুন কণ্ঠ কথোপকথন";
  return cleaned.startsWith(VOICE_CHAT_PREFIX) ? cleaned : `${VOICE_CHAT_PREFIX} ${cleaned}`;
};

export const isVoiceConversationTitle = (title: string) => title.startsWith(`${VOICE_CHAT_PREFIX} `);

export const shouldMinimizeVoice = (dx: number, dy: number) => dy > 70 && dy > Math.abs(dx) * 1.5;

export const recentVoiceConversations = (chats: ChatSession[], limit = 5) => chats
  .filter((chat) => isVoiceConversationTitle(chat.title) && !chat.archived && !chat.deletedAt)
  .sort((left, right) => right.updatedAt - left.updatedAt)
  .slice(0, limit);

export const shouldSpeakVoiceReply = (options: {
  userRequested: boolean;
  voicePanel: boolean;
  voiceMode: boolean;
  voiceReplyEnabled: boolean;
}) => options.userRequested && options.voiceReplyEnabled && (options.voicePanel || options.voiceMode);

/** Speak the selected persona's welcome before activating the microphone for a new call. */
export function beginVoiceAssistantSession(
  announceWelcome: boolean,
  speakWelcome: (onWelcomeEnd: () => void) => void,
  startListening: () => void,
) {
  if (announceWelcome) speakWelcome(startListening);
  else startListening();
}

/** One mic press interrupts an answer and listens; otherwise it toggles hands-free listening. */
export const voiceMicAction = (handsFree: boolean, isSpeaking: boolean): "interrupt" | "mute" | "listen" =>
  isSpeaking ? "interrupt" : handsFree ? "mute" : "listen";