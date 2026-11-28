import { describe, expect, it } from "vitest";
import { formatLocalDateTimeInput, localDateTimeInputToIso } from "@/lib/bannerSchedule";

describe("Admin banner schedule timezone handling", () => {
  it("round-trips a Dhaka-local schedule without shifting its UTC instant", () => {
    const utc = "2026-11-28T14:34:00.000Z";
    const localInput = formatLocalDateTimeInput(utc, -360);
    expect(localInput).toBe("2026-11-28T20:34");
    expect(localDateTimeInputToIso(localInput, -360)).toBe(utc);
  });

  it("rejects invalid local dates instead of saving a malformed schedule", () => {
    expect(localDateTimeInputToIso("2026-02-30T10:00", -360)).toBeNull();
    expect(localDateTimeInputToIso("", -360)).toBeNull();
  });
});