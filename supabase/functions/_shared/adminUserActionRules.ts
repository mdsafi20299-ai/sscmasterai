export type AdminUserAction = "send_password_reset" | "suspend" | "restore";

export const adminUserActionError = (
  isSuperAdmin: boolean,
  action: AdminUserAction,
  actorId: string,
  targetId: string,
  reason: string,
): string | null => {
  if (!isSuperAdmin) return "admin_access_denied";
  if ((action === "suspend" || action === "restore") && !reason.trim()) return "reason_required";
  if (action === "suspend" && actorId === targetId) return "cannot_suspend_self";
  return null;
};