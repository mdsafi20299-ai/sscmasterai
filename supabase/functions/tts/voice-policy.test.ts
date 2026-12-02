import { VoiceRequestSchema, openAiVoice } from "./voice-policy.ts";

Deno.test("Male and Female map to different real provider voices", () => {
  if (openAiVoice("male") !== "onyx") throw new Error("Male must use onyx");
  if (openAiVoice("female") !== "shimmer") throw new Error("Female must use shimmer");
});

Deno.test("Bengali is the default locale and unrecognized genders are rejected", () => {
  const parsed = VoiceRequestSchema.parse({ text: "হ্যালো" });
  if (parsed.lang !== "bn-BD") throw new Error("Expected Bengali");
  if (VoiceRequestSchema.safeParse({ text: "হ্যালো", gender: "unknown" }).success) throw new Error("Unknown gender accepted");
});