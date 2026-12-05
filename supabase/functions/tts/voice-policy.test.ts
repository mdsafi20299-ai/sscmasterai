import { VoiceRequestSchema, geminiVoice, openAiVoice } from "./voice-policy.ts";
import { VOICE_PERSONAS } from "../_shared/voice-personas.ts";

Deno.test("Male and Female map to different real provider voices", () => {
  if (openAiVoice("male") !== "onyx") throw new Error("Male must use onyx");
  if (openAiVoice("female") !== "shimmer") throw new Error("Female must use shimmer");
});

Deno.test("Bengali is the default locale and unrecognized genders are rejected", () => {
  const parsed = VoiceRequestSchema.parse({ text: "হ্যালো" });
  if (parsed.lang !== "bn-BD") throw new Error("Expected Bengali");
  if (VoiceRequestSchema.safeParse({ text: "হ্যালো", gender: "unknown" }).success) throw new Error("Unknown gender accepted");
});

Deno.test("Every character uses a distinct approved OpenAI voice and fixed gender", () => {
  const voices = VOICE_PERSONAS.map((persona) => openAiVoice(persona.gender, persona.id));
  if (new Set(voices).size !== VOICE_PERSONAS.length) throw new Error("Persona voices must be distinct");
  if (VOICE_PERSONAS.slice(0, 3).some((persona) => persona.gender !== "female")) throw new Error("First three characters must be female");
  if (VOICE_PERSONAS.slice(3).some((persona) => persona.gender !== "male")) throw new Error("Last three characters must be male");
  if (VoiceRequestSchema.safeParse({ text: "Hello", personaId: "unknown" }).success) throw new Error("Unknown persona accepted");
});
Deno.test("Every character keeps a distinct Lovable AI backup voice", () => {
  const voices = VOICE_PERSONAS.map((persona) => geminiVoice(persona.gender, persona.id));
  if (new Set(voices).size !== VOICE_PERSONAS.length) throw new Error("Backup voices must be distinct");
});
