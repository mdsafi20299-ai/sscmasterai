import { describe, expect, it } from "vitest";
import { getAdminPathState } from "@/lib/adminAccess";

const signedOut = {
  authLoading: false,
  hasUser: false,
  roleChecking: false,
  isSuperAdmin: false,
};

describe("Admin route access", () => {
  it("keeps ordinary app routes outside the Admin gate", () => {
    expect(getAdminPathState("/", signedOut)).toBe("app");
    expect(getAdminPathState("/admin-chat", signedOut)).toBe("app");
  });

  it("requires sign-in before Admin routes", () => {
    expect(getAdminPathState("/admin", signedOut)).toBe("sign-in");
    expect(getAdminPathState("/admin/learning-content", signedOut)).toBe("sign-in");
  });

  it("waits for the server role check before deciding access", () => {
    expect(getAdminPathState("/admin/coins", {
      authLoading: false,
      hasUser: true,
      roleChecking: true,
      isSuperAdmin: false,
    })).toBe("role-checking");
  });

  it("denies signed-in users without the server-verified Super Admin role", () => {
    expect(getAdminPathState("/admin/users", {
      authLoading: false,
      hasUser: true,
      roleChecking: false,
      isSuperAdmin: false,
    })).toBe("denied");
    expect(getAdminPathState("/admin/learning-content", {
      authLoading: false,
      hasUser: true,
      roleChecking: false,
      isSuperAdmin: false,
    })).toBe("denied");
  });

  it("allows Admin routes only after the server-verified role check passes", () => {
    expect(getAdminPathState("/admin/coins", {
      authLoading: false,
      hasUser: true,
      roleChecking: false,
      isSuperAdmin: true,
    })).toBe("allowed");
  });
});