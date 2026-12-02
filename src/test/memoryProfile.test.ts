import { describe, expect, it } from "vitest";
import { MAX_MEMORY_DESCRIPTION_LENGTH, parseMemoryProfile } from "@/lib/memoryProfile";

describe("AI memory profile", () => {
  it("keeps memory off unless the account owner enables it", () => {
    expect(parseMemoryProfile({ name: "Rafi", description: "SSC learner" }).enabled).toBe(false);
  });

  it("limits profile fields and description to safe lengths", () => {
    const profile = parseMemoryProfile({ name: "N".repeat(100), role: "R".repeat(80), batch: "B".repeat(50), description: "D".repeat(1600) });
    expect(profile.name).toHaveLength(80);
    expect(profile.role).toHaveLength(60);
    expect(profile.batch).toHaveLength(40);
    expect(profile.description).toHaveLength(MAX_MEMORY_DESCRIPTION_LENGTH);
  });
});