import { describe, expect, it } from "vitest";
import { normalizeAdminEmail, validateAdminRegistration } from "@/lib/adminRegistrationRules";

const validInput = {
  name: "Admin Example",
  batch: "2027",
  phone: "+1 202-555-0100",
  email: "admin@example.com",
  password: "new-secret-123",
  confirmPassword: "new-secret-123",
};

describe("Admin registration validation", () => {
  it("normalizes the sign-in email", () => {
    expect(normalizeAdminEmail("  ADMIN@EXAMPLE.COM ")).toBe("admin@example.com");
  });

  it("accepts a complete registration with a valid email and phone", () => {
    expect(validateAdminRegistration(validInput)).toBeNull();
  });

  it("rejects malformed email addresses", () => {
    expect(validateAdminRegistration({ ...validInput, email: "not-an-email" })).toBe("email");
  });

  it("rejects phone numbers outside the accepted digit range", () => {
    expect(validateAdminRegistration({ ...validInput, phone: "123" })).toBe("phone");
  });

  it("requires matching password confirmation", () => {
    expect(validateAdminRegistration({ ...validInput, confirmPassword: "different-secret" })).toBe("password_mismatch");
  });
});