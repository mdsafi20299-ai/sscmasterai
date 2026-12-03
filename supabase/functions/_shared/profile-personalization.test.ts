import { addProfileMemoryToRequest, buildUserRecognitionContext, getEnabledProfileMemory } from "./profile-personalization.ts";

Deno.test("profile memory is excluded while disabled", () => {
  const memory = getEnabledProfileMemory({ aiMemory: "Bengali only" });
  if (addProfileMemoryToRequest(memory, "Explain photosynthesis") !== "Explain photosynthesis") {
    throw new Error("disabled profile memory must not enter the request");
  }
});

Deno.test("enabled legacy profile notes remain included within the memory context limit", () => {
  const legacyNote = "M".repeat(510);
  const memory = getEnabledProfileMemory({ aiMemoryEnabled: true, aiMemory: legacyNote });
  if (!memory.includes(legacyNote.slice(0, 500)) || memory.length > 2000) throw new Error("legacy profile preferences should remain readable within the context limit");
  const request = addProfileMemoryToRequest(memory, "Explain photosynthesis");
  if (!request.includes(legacyNote.slice(0, 500)) || !request.includes("Explain photosynthesis")) {
    throw new Error("enabled profile memory and current request must both be included");
  }
});

Deno.test("enabled memory profile fields reach the AI while disabled profile fields stay private", () => {
  const preferences = { aiMemoryEnabled: true, memoryProfile: { enabled: true, name: "Rafi", role: "Student", batch: "2027", description: "Learning algebra" } };
  const memory = getEnabledProfileMemory(preferences);
  if (!memory.includes("Rafi") || !memory.includes("Learning algebra")) throw new Error("saved profile memory should be included when enabled");
  const disabled = getEnabledProfileMemory({ ...preferences, aiMemoryEnabled: false });
  if (disabled) throw new Error("disabled memory must not enter the request");
});

Deno.test("explicitly enabled categorized memories reach the AI without credentials or contact details", () => {
  const memory = getEnabledProfileMemory({
    aiMemoryEnabled: true,
    aiMemories: [
      { id: "1", category: "project", content: "Build a study planner" },
      { id: "2", category: "instructions", content: "My password is unsafe-example" },
      { id: "3", category: "profile", content: "mail@example.com" },
    ],
  });
  if (!memory.includes("Build a study planner") || memory.includes("unsafe-example") || memory.includes("mail@example.com")) {
    throw new Error("only safe, categorized memory should enter the model context");
  }
});

Deno.test("authenticated profile identity is included only for a direct recognition question", () => {
  const profile = { fullName: "Rafi", batch: "2027" };
  const direct = buildUserRecognitionContext("তুমি কি আমাকে চিনো?", profile);
  if (!direct.includes("Rafi") || !direct.includes("2027")) throw new Error("the direct recognition answer should use the current user's verified profile");
  if (buildUserRecognitionContext("আজকের আবহাওয়া কেমন?", profile)) throw new Error("identity data must not enter unrelated requests");
});