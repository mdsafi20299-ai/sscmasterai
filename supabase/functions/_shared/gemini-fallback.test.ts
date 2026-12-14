import { assert, assertEquals } from "jsr:@std/assert@1";
import { GEMINI_FALLBACK_MODELS, shouldTryNextGeminiModel } from "./gemini-fallback.ts";

Deno.test("busy, retired or rate-limited Gemini models move on to the next model", () => {
  for (const status of [404, 429, 500, 503]) assert(shouldTryNextGeminiModel(status));
});

Deno.test("a wrong key or bad request stops instead of trying every model", () => {
  for (const status of [400, 401, 403]) assertEquals(shouldTryNextGeminiModel(status), false);
});

Deno.test("the fast lite model is tried first and a full model remains as backup", () => {
  assert(GEMINI_FALLBACK_MODELS[0].includes("lite"));
  assert(GEMINI_FALLBACK_MODELS.some((model) => !model.includes("lite")));
});
