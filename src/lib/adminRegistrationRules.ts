import { isValidSelfDeclaredAdminAge } from "@/lib/adminVerificationRules";

export type AdminRegistrationInput = {
  name: string;
  batch: string;
  phone: string;
  age: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type AdminRegistrationError = "required" | "email" | "phone" | "age" | "password_mismatch" | null;

export const normalizeAdminEmail = (email: string) => email.trim().toLowerCase();

export const validateAdminRegistration = (input: AdminRegistrationInput): AdminRegistrationError => {
  if (!input.name.trim() || !input.batch.trim() || !input.phone.trim() || !input.age.trim() || !input.email.trim() || !input.password) {
    return "required";
  }

  const email = normalizeAdminEmail(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "email";

  const phone = input.phone.trim();
  const phoneDigits = phone.replace(/\D/g, "");
  if (!/^[+()\d\s-]+$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) return "phone";

  if (!isValidSelfDeclaredAdminAge(input.age)) return "age";

  if (input.password !== input.confirmPassword) return "password_mismatch";
  return null;
};