export type AdminPathState =
  | "app"
  | "auth-loading"
  | "sign-in"
  | "role-checking"
  | "denied"
  | "allowed";

export type AdminAccessSnapshot = {
  authLoading: boolean;
  hasUser: boolean;
  roleChecking: boolean;
  isSuperAdmin: boolean;
};

export const getAdminPathState = (
  pathname: string,
  snapshot: AdminAccessSnapshot,
): AdminPathState => {
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  if (!isAdminPath) return "app";
  if (snapshot.authLoading) return "auth-loading";
  if (!snapshot.hasUser) return "sign-in";
  if (snapshot.roleChecking) return "role-checking";
  return snapshot.isSuperAdmin ? "allowed" : "denied";
};