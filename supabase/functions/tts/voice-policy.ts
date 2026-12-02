import { z } from "npm:zod@3.25.76";

export const VoiceRequestSchema = z.object({
  text: z.string().trim().min(1).max(4500),
  gender: z.enum(["male", "female"]).default("female"),
  lang: z.string().regex(/^[a-z]{2,3}(?:-[A-Za-z]{2,8})?$/).default("bn-BD"),
}).strict();

export const openAiVoice = (gender: "male" | "female") => gender === "male" ? "onyx" : "shimmer";