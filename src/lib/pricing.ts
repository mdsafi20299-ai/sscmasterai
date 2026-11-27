/**
 * Single source of truth for premium pricing.
 * Every paywall, pricing card, checkout and marketing string must read from here.
 */
export const PRICING = {
  monthly: { id: "monthly" as const, label: "মাসিক", labelEn: "Monthly", price: 122, days: 30, sub: "/মাস" },
  threeMonth: { id: "three_month" as const, label: "৩ মাস", labelEn: "3 Months", price: 320, days: 90, sub: "/৩ মাস" },
  halfYearly: { id: "halfYearly" as const, label: "৬ মাস", labelEn: "6 Months", price: 650, days: 182, sub: "/৬ মাস" },
  yearly: { id: "yearly" as const, label: "বার্ষিক", labelEn: "Yearly", price: 1199, days: 365, sub: "/বছর" },
  lifetime: { id: "lifetime" as const, label: "লাইফটাইম", labelEn: "Lifetime", price: 11999, days: 36500, sub: "/একবার" },
};

export type PlanId = keyof typeof PRICING;

/** ৳1199 saved compared to 12 monthly payments. */
export const YEARLY_SAVING = PRICING.monthly.price * 12 - PRICING.yearly.price;

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const toBn = (n: number | string) =>
  String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

export const priceBn = (plan: PlanId) => `৳${toBn(PRICING[plan].price)}`;
