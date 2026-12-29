import { describe, expect, it } from "vitest";
import { buildChatRecallContext } from "@/lib/chatRecall";
import { VOICE_PERSONAS } from "../../supabase/functions/_shared/voice-personas";

describe("voice persona gender and bilingual contracts", () => {
  it("keeps the three female and three male personas explicit", () => {
    expect(VOICE_PERSONAS.filter((persona) => persona.gender === "female").map((persona) => persona.id)).toEqual(["cat", "prova", "mera"]);
    expect(VOICE_PERSONAS.filter((persona) => persona.gender === "male").map((persona) => persona.id)).toEqual(["jackson", "zero", "safi"]);
  });

  it("requires every persona to provide Bengali and English greetings and voice styles", () => {
    for (const persona of VOICE_PERSONAS) {
      expect(persona.greeting.bn.length).toBeGreaterThan(0);
      expect(persona.greeting.en.length).toBeGreaterThan(0);
      expect(persona.responseStyle).toMatch(/Bengali|বাংলা/i);
      expect(persona.responseStyle).toMatch(/English/i);
    }
  });
});

describe("previous chat recall", () => {
  const chats = [
    {
      id: "old-project", title: "SSC Master AI voice modules", updatedAt: 10, saved: true,
      messages: [
        { role: "user" as const, content: "SSC Master AI-তে voice assistant modules যোগ করেছিলাম" },
        { role: "assistant" as const, content: "voice assistant এবং speech modules নিয়ে কাজ করা হয়েছিল" },
      ],
    },
    {
      id: "other", title: "Math help", updatedAt: 20, saved: false,
      messages: [{ role: "user" as const, content: "ত্রিভুজের ক্ষেত্রফল বের করো" }],
    },
  ];
  it("recalls a relevant older project in a new chat", () => {
    const context = buildChatRecallContext("আগে voice assistant modules কী করেছিলাম?", chats, "new-session");
    expect(context).toContain("SSC Master AI voice modules");
    expect(context).toContain("voice assistant modules যোগ করেছিলাম");
  });
  it("does not include another current session or sensitive credential messages", () => {
    const context = buildChatRecallContext("আগের API key নিয়ে বলো", [
      { ...chats[0], messages: [{ role: "user" as const, content: "আমার API key is secret-value" }] },
    ], "old-project");
    expect(context).toBe("");
  });
  it("returns an empty context when no prior chat matches", () => {
    expect(buildChatRecallContext("জ্যামিতি", chats, "new-session")).toBe("");
  });
});
