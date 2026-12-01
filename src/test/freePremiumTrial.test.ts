import { describe, expect, it } from "vitest";
import { FREE_PREMIUM_TRIAL_DAYS, getFreePremiumTrialDaysRemaining } from "@/lib/freePremiumTrial";

describe("one-day free Premium trial", () => {
  it("sets the planned duration to one day", () => {
    expect(FREE_PREMIUM_TRIAL_DAYS).toBe(1);
  });

  it("shows one day until the server expiry and none after expiry", () => {
    const now = Date.parse("2026-12-01T00:00:00.000Z");
    const expiry = new Date(now + 24 * 60 * 60 * 1000).toISOString();

    expect(getFreePremiumTrialDaysRemaining(expiry, now)).toBe(1);
    expect(getFreePremiumTrialDaysRemaining(expiry, now + 24 * 60 * 60 * 1000)).toBe(0);
  });
});