import { describe, expect, it } from "vitest";
import { ADMIN_CATEGORIES, adminCategoryOptionPath, adminStatRoute } from "@/data/adminCategories";

describe("Admin Control Center categories", () => {
  it("shows all 22 Admin sections including the Founder management center", () => {
    expect(ADMIN_CATEGORIES).toHaveLength(22);
    expect(adminCategoryOptionPath("founder", 0)).toBe("/admin/founder");
    expect(adminCategoryOptionPath("certificates", 0)).toBe("/admin/certificates");
    expect(ADMIN_CATEGORIES.some((category) => category.key === "coin-operations")).toBe(true);
    expect(ADMIN_CATEGORIES.some((category) => category.key === "banner-ads")).toBe(true);
    expect(ADMIN_CATEGORIES.some((category) => category.key === "payment-review")).toBe(true);
    expect(ADMIN_CATEGORIES.some((category) => category.key === "admin-ai")).toBe(true);
    expect(ADMIN_CATEGORIES.some((category) => category.key === "analytics")).toBe(true);
  });

  it("opens the Coin Operations choice in the existing secure coin-sending screen", () => {
    const category = ADMIN_CATEGORIES.find((item) => item.key === "coin-operations");
    expect(category?.items).toEqual(["Wallets & send coins", "Reward rules, claims & ranking"]);
    expect(adminCategoryOptionPath("coin-operations", 0)).toBe("/admin/coins");
    expect(adminCategoryOptionPath("coin-operations", 1)).toBe("/admin/rewards");
  });

  it("keeps all other Admin options on their existing destinations", () => {
    expect(adminCategoryOptionPath("users", 2)).toBe("/admin/c/users/2");
    expect(adminCategoryOptionPath("users", 0)).toBe("/admin/users");
    expect(adminCategoryOptionPath("ai-center", 24)).toBe("/admin/models");
    expect(adminCategoryOptionPath("banner-ads", 0)).toBe("/admin/banners");
    expect(adminCategoryOptionPath("payment-review", 0)).toBe("/admin/payments");
    expect(adminCategoryOptionPath("admin-ai", 0)).toBe("/admin/chat");
    expect(adminCategoryOptionPath("analytics", 0)).toBe("/admin/c/analytics/0");
  });

  it("opens each dashboard metric on an existing related Admin screen", () => {
    expect(adminStatRoute("users")).toBe("/admin/users");
    expect(adminStatRoute("students")).toBe("/admin/users");
    expect(adminStatRoute("premium_users")).toBe("/admin/users");
    expect(adminStatRoute("revenue")).toBe("/admin/payments");
    expect(adminStatRoute("model_tests")).toBe("/admin/models");
    expect(adminStatRoute("content")).toBe("/admin/c/education");
    expect(adminStatRoute("new_users_7d")).toBe("/admin/users");
    expect(adminStatRoute("admins")).toBe("/admin/users");
    expect(adminStatRoute("unknown_metric")).toBe("/admin");
  });

  it("routes Education Learning Content to its protected editor", () => {
    expect(adminCategoryOptionPath("education", 0)).toBe("/admin/learning-content");
  });
});