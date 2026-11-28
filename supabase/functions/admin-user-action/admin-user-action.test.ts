import { adminUserActionError } from "../_shared/adminUserActionRules.ts";

Deno.test("non-super-admins cannot perform account actions", () => {
  if (adminUserActionError(false, "send_password_reset", "admin-1", "user-1", "") !== "admin_access_denied") {
    throw new Error("Expected all account actions to require a Super Admin.");
  }
});

Deno.test("suspend and restore require an audit reason", () => {
  if (adminUserActionError(true, "suspend", "admin-1", "user-1", "  ") !== "reason_required") {
    throw new Error("Expected suspension to require a non-empty reason.");
  }
  if (adminUserActionError(true, "restore", "admin-1", "user-1", "") !== "reason_required") {
    throw new Error("Expected restoration to require a non-empty reason.");
  }
});

Deno.test("a Super Admin cannot suspend their own account", () => {
  if (adminUserActionError(true, "suspend", "admin-1", "admin-1", "self protection") !== "cannot_suspend_self") {
    throw new Error("Expected self-suspension to be blocked.");
  }
});

Deno.test("a Super Admin can request a password reset for another user", () => {
  if (adminUserActionError(true, "send_password_reset", "admin-1", "user-1", "") !== null) {
    throw new Error("Expected a password reset request to be allowed for another user.");
  }
});