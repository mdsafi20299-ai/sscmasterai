import { describe, expect, it } from "vitest";
import { beginVoiceAssistantSession, isVoiceConversationTitle, recentVoiceConversations, shouldSpeakVoiceReply, shouldMinimizeVoice, voiceConversationTitle, voiceMicAction } from "@/lib/voiceAssistantChat";

const chat = (id: string, title: string, updatedAt: number, overrides: Record<string, unknown> = {}) => ({
  id,
  title,
  updatedAt,
  messages: [],
  saved: false,
  ...overrides,
});

describe("voice conversation history", () => {
  it("speaks the welcome before listening on a new call, and does not repeat it when resuming", () => {
    const sequence: string[] = [];
    let finishWelcome: (() => void) | undefined;
    beginVoiceAssistantSession(true, (onEnd) => {
      sequence.push("welcome");
      finishWelcome = onEnd;
    }, () => sequence.push("listen"));

    expect(sequence).toEqual(["welcome"]);
    finishWelcome?.();
    expect(sequence).toEqual(["welcome", "listen"]);

    beginVoiceAssistantSession(false, () => sequence.push("unexpected welcome"), () => sequence.push("resume listening"));
    expect(sequence).toEqual(["welcome", "listen", "resume listening"]);
  });

  it("minimizes only on a deliberate downward gesture", () => {
    expect(shouldMinimizeVoice(5, 120)).toBe(true);
    expect(shouldMinimizeVoice(5, -120)).toBe(false);
    expect(shouldMinimizeVoice(120, 5)).toBe(false);
    expect(shouldMinimizeVoice(0, 10)).toBe(false);
  });
  it("marks a title once and recognizes only voice-prefixed conversations", () => {
    expect(voiceConversationTitle("গণিত বুঝিয়ে দাও")).toBe("🎙️ Voice · গণিত বুঝিয়ে দাও");
    expect(voiceConversationTitle("🎙️ Voice · গণিত বুঝিয়ে দাও")).toBe("🎙️ Voice · গণিত বুঝিয়ে দাও");
    expect(isVoiceConversationTitle("🎙️ Voice · ইংরেজি ব্যাকরণ")).toBe(true);
    expect(isVoiceConversationTitle("ইংরেজি ব্যাকরণ")).toBe(false);
  });

  it("shows only the five most recent active voice conversations", () => {
    const chats = [
      chat("old", "🎙️ Voice · পুরোনো", 1),
      chat("newest", "🎙️ Voice · সর্বশেষ", 8),
      chat("archived", "🎙️ Voice · আর্কাইভ", 10, { archived: true }),
      chat("deleted", "🎙️ Voice · মুছে ফেলা", 11, { deletedAt: 1 }),
      chat("text", "সাধারণ chat", 12),
      ...[2, 3, 4, 5, 6].map((time) => chat(`voice-${time}`, `🎙️ Voice · ${time}`, time)),
    ] as Parameters<typeof recentVoiceConversations>[0];

    expect(recentVoiceConversations(chats).map((item) => item.id)).toEqual([
      "newest", "voice-6", "voice-5", "voice-4", "voice-3",
    ]);
  });

  it("speaks only after a user request and respects the voice-reply setting", () => {
    expect(shouldSpeakVoiceReply({ userRequested: false, voicePanel: true, voiceMode: false, voiceReplyEnabled: true })).toBe(false);
    expect(shouldSpeakVoiceReply({ userRequested: true, voicePanel: true, voiceMode: false, voiceReplyEnabled: true })).toBe(true);
    expect(shouldSpeakVoiceReply({ userRequested: true, voicePanel: true, voiceMode: false, voiceReplyEnabled: false })).toBe(false);
  });

  it("lets one microphone press interrupt a speaking answer and resume listening", () => {
    expect(voiceMicAction(true, true)).toBe("interrupt");
    expect(voiceMicAction(true, false)).toBe("mute");
    expect(voiceMicAction(false, false)).toBe("listen");
  });
});