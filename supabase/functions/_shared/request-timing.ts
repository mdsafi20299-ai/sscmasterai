/** Stage durations for the `Server-Timing` header: numbers only, never prompts, answers or ids. */
export function createRequestTiming(now: () => number = () => performance.now()) {
  let last = now();
  const stages: Array<{ name: string; ms: number }> = [];
  return {
    mark(name: string) {
      const current = now();
      stages.push({ name, ms: Math.max(0, current - last) });
      last = current;
    },
    header: () => stages.map((stage) => `${stage.name};dur=${stage.ms.toFixed(0)}`).join(", "),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * The user id a bearer token claims, WITHOUT verifying it. Use only to start reads early;
 * discard them unless the verified user id is the same.
 */
export function unverifiedTokenSubject(authorization: string | null): string | null {
  const payload = authorization?.replace(/^Bearer\s+/i, "").split(".")[1];
  if (!payload) return null;
  try {
    const padded = payload.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const subject = (JSON.parse(atob(padded)) as { sub?: unknown }).sub;
    return typeof subject === "string" && UUID.test(subject) ? subject : null;
  } catch {
    return null;
  }
}
