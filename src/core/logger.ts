/**
 * Structured logger — single place for all app logging.
 * Never log secrets. Values are shallow-redacted for known sensitive keys.
 */
export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  ts: string;
  level: LogLevel;
  scope: string;
  message: string;
  data?: Record<string, unknown>;
}

const SENSITIVE = /(api[_-]?key|token|secret|password|authorization|bearer)/i;
const BUFFER_KEY = "ssc-log-buffer";
const MAX_BUFFER = 200;

const redact = (data?: Record<string, unknown>): Record<string, unknown> | undefined => {
  if (!data) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    out[k] = SENSITIVE.test(k) ? "[redacted]" : v;
  }
  return out;
};

const buffer: LogEntry[] = [];

const persist = (entry: LogEntry) => {
  buffer.push(entry);
  if (buffer.length > MAX_BUFFER) buffer.shift();
  try {
    sessionStorage.setItem(BUFFER_KEY, JSON.stringify(buffer.slice(-50)));
  } catch {
    /* storage full / unavailable — logging must never throw */
  }
};

const emit = (level: LogLevel, scope: string, message: string, data?: Record<string, unknown>) => {
  const entry: LogEntry = { ts: new Date().toISOString(), level, scope, message, data: redact(data) };
  persist(entry);
  const line = `[${entry.ts}] ${level.toUpperCase()} (${scope}) ${message}`;
  if (level === "error") console.error(line, entry.data ?? "");
  else if (level === "warn") console.warn(line, entry.data ?? "");
  else if (import.meta.env.DEV) console.log(line, entry.data ?? "");
};

export const logger = {
  debug: (scope: string, message: string, data?: Record<string, unknown>) => emit("debug", scope, message, data),
  info: (scope: string, message: string, data?: Record<string, unknown>) => emit("info", scope, message, data),
  warn: (scope: string, message: string, data?: Record<string, unknown>) => emit("warn", scope, message, data),
  error: (scope: string, message: string, data?: Record<string, unknown>) => emit("error", scope, message, data),
  /** Recent structured entries — used by the Debug Logs screen. */
  recent: (): LogEntry[] => [...buffer].reverse(),
  clear: () => {
    buffer.length = 0;
    try { sessionStorage.removeItem(BUFFER_KEY); } catch { /* ignore */ }
  },
};
