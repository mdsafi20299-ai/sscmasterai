import { describe, expect, it } from "vitest";
import { parseFounderProfile } from "@/lib/founderProfile";

 describe("parseFounderProfile", () => {
  it("keeps supplied projects explicitly labelled as concepts", () => {
    const result = parseFounderProfile({ name: "Safi Shekh", biography: "Founder", projects: [{ name: "OMNEX", description: "AI assistant", status: "Concept" }] });
    expect(result?.projects[0]?.status).toBe("Concept");
  });
  it("rejects content without the required identity and biography", () => {
    expect(parseFounderProfile({ name: "Safi Shekh" })).toBeNull();
  });
});
