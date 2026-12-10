import { describe, expect, it } from "vitest";
import { AI_MODELS } from "@/data/aiModels";
import {
  canAccessModel,
  getChatCollaborators,
  getFinalCoordinator,
  hasSuccessfulModelFinish,
  getModelPolicy,
  PROVA_MODEL_POLICY,
  SUPER_VISION_POLICY,
} from "../../supabase/functions/_shared/ai-model-policy";

describe("SSC Master AI model policy", () => {
  it("offers exactly the three user-defined free Prova models and Premium Super Vision", () => {
    expect(AI_MODELS.map((model) => model.id)).toEqual([
      "prova-2.7",
      "prova-3.7",
      "prova-5.6",
      "super-vision",
    ]);
    expect(AI_MODELS.slice(0, 3).every((model) => !model.premium)).toBe(true);
    expect(AI_MODELS[3]?.premium).toBe(true);
  });

  it("runs all three Prova models for free users and adds Super Vision for Pro users", () => {
    expect(getChatCollaborators(false).map((model) => model.id)).toEqual(PROVA_MODEL_POLICY.map((model) => model.id));
    expect(getChatCollaborators(true).map((model) => model.id)).toEqual([
      "prova-2.7",
      "prova-3.7",
      "prova-5.6",
      "super-vision",
    ]);
  });

  it("uses real distinct model endpoints and the correct final coordinator", () => {
    expect(new Set(AI_MODELS.map((model) => model.engineId)).size).toBe(4);
    expect(AI_MODELS.map((model) => model.engineId)).toEqual(["openai/gpt-5.6-terra", "openai/gpt-5.6-sol", "openai/gpt-5.5", "openai/gpt-6-astra"]);
    expect(getFinalCoordinator(false)).toMatchObject({ id: "central-coordinator", engineId: "openai/gpt-5.5" });
    expect(getFinalCoordinator(true)).toMatchObject({ id: "super-vision-review", engineId: "openai/gpt-6-astra" });
  });

  it("enforces Premium access to Super Vision and rejects unlisted models", () => {
    expect(canAccessModel("prova-2.7", false)).toBe(true);
    expect(canAccessModel(SUPER_VISION_POLICY.id, false)).toBe(false);
    expect(canAccessModel(SUPER_VISION_POLICY.id, true)).toBe(true);
    expect(getModelPolicy("not-a-configured-model")).toBeUndefined();
  });

  it("does not treat a partial or cancelled stream as a completed model", () => {
    expect(hasSuccessfulModelFinish({ choices: [{ finish_reason: "stop" }] })).toBe(true);
    expect(hasSuccessfulModelFinish({ choices: [{ finish_reason: "length" }] })).toBe(true);
    expect(hasSuccessfulModelFinish({ choices: [{ finish_reason: null }] })).toBe(false);
    expect(hasSuccessfulModelFinish({ choices: [{ finish_reason: "error" }] })).toBe(false);
  });
});