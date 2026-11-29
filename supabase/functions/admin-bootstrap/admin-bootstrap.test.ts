import { canBootstrapSuperAdmin } from "../_shared/adminBootstrapRules.ts";

Deno.test("existing server-verified Super Admin access is preserved", () => {
  if (!canBootstrapSuperAdmin({ alreadySuperAdmin: true, emailConfirmed: true, emailAllowlisted: false })) {
    throw new Error("An existing Super Admin should remain allowed.");
  }
  if (canBootstrapSuperAdmin({ alreadySuperAdmin: true, emailConfirmed: false, emailAllowlisted: false })) {
    throw new Error("An unconfirmed account must not pass the bootstrap check.");
  }
});

Deno.test("only a confirmed, allowlisted email can bootstrap Super Admin", () => {
  if (!canBootstrapSuperAdmin({ alreadySuperAdmin: false, emailConfirmed: true, emailAllowlisted: true })) {
    throw new Error("A confirmed allowlisted account should be eligible.");
  }
  if (canBootstrapSuperAdmin({ alreadySuperAdmin: false, emailConfirmed: false, emailAllowlisted: true })) {
    throw new Error("An unconfirmed allowlisted account must not receive the role.");
  }
  if (canBootstrapSuperAdmin({ alreadySuperAdmin: false, emailConfirmed: true, emailAllowlisted: false })) {
    throw new Error("A confirmed non-allowlisted account must not receive the role.");
  }
});