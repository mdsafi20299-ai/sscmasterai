import { addProfileMemoryToRequest, getEnabledProfileMemory } from "./profile-personalization.ts";

Deno.test("profile memory is excluded while disabled", () => {
  const memory = getEnabledProfileMemory({ aiMemory: "Bengali only" });
  if (addProfileMemoryToRequest(memory, "Explain photosynthesis") !== "Explain photosynthesis") {
    throw new Error("disabled profile memory must not enter the request");
  }
});

Deno.test("enabled profile memory is included and capped at 500 characters", () => {
  const memory = getEnabledProfileMemory({ aiMemoryEnabled: true, aiMemory: "M".repeat(510) });
  if (memory.length !== 500) throw new Error("profile memory must be capped at 500 characters");
  const request = addProfileMemoryToRequest(memory, "Explain photosynthesis");
  if (!request.includes("M".repeat(500)) || !request.includes("Explain photosynthesis")) {
    throw new Error("enabled profile memory and current request must both be included");
  }
});