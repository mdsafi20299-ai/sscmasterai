type ClaimsClient = {
  auth: { getClaims: (jwt: string) => Promise<{ data: { claims?: Record<string, unknown> } | null; error: unknown }> };
};

/**
 * The signed-in student's id, or null. `getClaims` checks the token's signature against the project's
 * published keys without a network round trip (older token types are checked by the auth server),
 * which saves most of a second on every AI answer. Admin functions keep the full `getUser` check.
 */
export async function verifiedUserId(authClient: ClaimsClient, authorization: string): Promise<string | null> {
  const { data, error } = await authClient.auth.getClaims(authorization.replace(/^Bearer\s+/i, ""));
  const claims = data?.claims;
  if (error || !claims || claims.role !== "authenticated" || claims.is_anonymous === true) return null;
  return typeof claims.sub === "string" && claims.sub ? claims.sub : null;
}
