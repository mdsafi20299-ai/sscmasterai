import { describe, expect, it } from "vitest";
import { ADMIN_CATEGORIES, adminCategoryOptionPath } from "@/data/adminCategories";

describe("Admin Control Center categories", () => {
  it("shows the requested 16 sections including Coin Operations", () => {
    expect(ADMIN_CATEGORIES).toHaveLength(16);
    expect(ADMIN_CATEGORIES.some((category) => category.key === "coin-operations")).toBe(true);
  });

  it("opens the Coin Operations choice in the existing secure coin-sending screen", () => {
    const category = ADMIN_CATEGORIES.find((item) => item.key === "coin-operations");
    expect(category?.items).toEqual(["Wallets & send coins"]);
    expect(adminCategoryOptionPath("coin-operations", 0)).toBe("/admin/coins");
  });

  it("keeps all other Admin options on their existing destinations", () => {
    expect(adminCategoryOptionPath("users", 2)).toBe("/admin/c/users/2");
  });
});