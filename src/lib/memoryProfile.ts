export type MemoryProfile = {
  enabled: boolean;
  name: string;
  role: string;
  batch: string;
  description: string;
};

export const MAX_MEMORY_DESCRIPTION_LENGTH = 1500;

export const DEFAULT_MEMORY_PROFILE: MemoryProfile = {
  enabled: false,
  name: "",
  role: "",
  batch: "",
  description: "",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readText = (value: unknown, maxLength: number) =>
  typeof value === "string" ? value.slice(0, maxLength) : "";

export const parseMemoryProfile = (value: unknown, fallback: Partial<MemoryProfile> = {}): MemoryProfile => {
  const saved = isRecord(value) ? value : {};
  return {
    enabled: saved.enabled === true,
    name: readText(saved.name ?? fallback.name, 80),
    role: readText(saved.role ?? fallback.role, 60),
    batch: readText(saved.batch ?? fallback.batch, 40),
    description: readText(saved.description ?? fallback.description, MAX_MEMORY_DESCRIPTION_LENGTH),
  };
};