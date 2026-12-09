import { describe, expect, it } from "vitest";
import {
  canReviewCoinPriceChange,
  canSetCertificateStatus,
  parseCoinPriceChangeResult,
  priceChangeNeedsIndependentReview,
} from "@/lib/adminSecurityRules";

describe("admin security workflows", () => {
  it("requires independent review when a public coin price is lowered", () => {
    expect(priceChangeNeedsIndependentReview(100, 80)).toBe(true);
    expect(priceChangeNeedsIndependentReview(100, 100)).toBe(false);
    expect(priceChangeNeedsIndependentReview(100, 120)).toBe(false);
  });

  it("does not let the requester approve their own price decrease", () => {
    expect(canReviewCoinPriceChange("admin-a", "admin-a")).toBe(false);
    expect(canReviewCoinPriceChange("admin-a", "admin-b")).toBe(true);
    expect(canReviewCoinPriceChange("admin-a", null)).toBe(false);
  });

  it("blocks restoring one's own certificate while allowing independent review", () => {
    expect(canSetCertificateStatus("admin-a", "admin-a", "valid")).toBe(false);
    expect(canSetCertificateStatus("admin-b", "admin-a", "valid")).toBe(true);
    expect(canSetCertificateStatus("admin-a", "admin-a", "revoked")).toBe(true);
  });

  it("accepts only known server price-change states", () => {
    expect(parseCoinPriceChangeResult({ status: "pending_approval", request_id: "req-1" })).toEqual({
      status: "pending_approval",
      requestId: "req-1",
    });
    expect(parseCoinPriceChangeResult({ status: "rate_limited" })).toBeNull();
  });
});