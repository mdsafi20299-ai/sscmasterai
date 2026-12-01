import { describe, expect, it } from "vitest";
import { normalizeAdminEmail, validateAdminRegistration } from "@/lib/adminRegistrationRules";

const validInput = {
  name: "Admin Example",
  batch: "2027",
  phone: "+1 202-555-0100",
  age: "18",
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

  it("requires an age from 18 through 120", () => {
    expect(validateAdminRegistration({ ...validInput, age: "" })).toBe("required");
    expect(validateAdminRegistration({ ...validInput, age: "17" })).toBe("age");
    expect(validateAdminRegistration({ ...validInput, age: "18" })).toBeNull();
    expect(validateAdminRegistration({ ...validInput, age: "120" })).toBeNull();
    expect(validateAdminRegistration({ ...validInput, age: "121" })).toBe("age");
  });

  it("requires matching password confirmation", () => {
    expect(validateAdminRegistration({ ...validInput, confirmPassword: "different-secret" })).toBe("password_mismatch");
  });
});