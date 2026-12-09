export type CoinPriceChangeStatus =
  | "unchanged"
  | "updated"
  | "pending_approval"
  | "approved"
  | "rejected"
  | "stale";

export type CoinPriceChangeResult = {
  status: CoinPriceChangeStatus;
  requestId?: string;
  credits?: number;
  coins?: number;
};

export function priceChangeNeedsIndependentReview(currentCoins: number, proposedCoins: number) {
  return Number.isFinite(currentCoins) && Number.isFinite(proposedCoins) && proposedCoins < currentCoins;
}

export function canReviewCoinPriceChange(requestedBy: string, reviewerId: string | null | undefined) {
  return Boolean(reviewerId && requestedBy && requestedBy !== reviewerId);
}

export function canSetCertificateStatus(actorId: string | null | undefined, ownerId: string, status: "valid" | "revoked") {
  return status !== "valid" || !actorId || actorId !== ownerId;
}

export function parseCoinPriceChangeResult(value: unknown): CoinPriceChangeResult | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const status = record.status;
  if (status !== "unchanged" && status !== "updated" && status !== "pending_approval" &&
      status !== "approved" && status !== "rejected" && status !== "stale") return null;
  return {
    status,
    ...(typeof record.request_id === "string" ? { requestId: record.request_id } : {}),
    ...(typeof record.credits === "number" ? { credits: record.credits } : {}),
    ...(typeof record.coins === "number" ? { coins: record.coins } : {}),
  };
}