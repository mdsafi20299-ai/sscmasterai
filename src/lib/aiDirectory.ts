import entries from "@/data/aiDirectory.json";

export const DIRECTORY_CATEGORIES = [
  { id: "all", label: "সব" },
  { id: "mcp", label: "MCP Server" },
  { id: "assistant", label: "AI সহকারী" },
  { id: "builder", label: "অ্যাপ নির্মাতা" },
  { id: "coding", label: "কোডিং AI" },
  { id: "media", label: "ছবি · ভিডিও · অডিও" },
  { id: "study", label: "পড়াশোনা" },
  { id: "developer", label: "ডেভেলপার" },
  { id: "website", label: "ওয়েবসাইট" },
] as const;

export type DirectoryCategoryId = typeof DIRECTORY_CATEGORIES[number]["id"];
export type DirectoryEntry = { name: string; url: string; category: Exclude<DirectoryCategoryId, "all">; description: string };

export const AI_DIRECTORY = entries as DirectoryEntry[];

export const isDirectoryCategory = (value: string | null): value is DirectoryCategoryId =>
  DIRECTORY_CATEGORIES.some((category) => category.id === value);

const fold = (value: string) => value.normalize("NFC").toLocaleLowerCase();

/** First letter used by the A–Z row; names that do not start with A–Z fall under "#". */
export const directoryLetter = (name: string) => {
  const first = name.trim().charAt(0).toUpperCase();
  return first >= "A" && first <= "Z" ? first : "#";
};

/** Curated entries matching the search text, category and A–Z letter, sorted A–Z. */
export function filterDirectory(list: DirectoryEntry[], options: { query?: string; category?: DirectoryCategoryId; letter?: string }) {
  const words = fold(options.query ?? "").split(/\s+/u).filter(Boolean);
  const category = options.category ?? "all";
  return list
    .filter((entry) => category === "all" || entry.category === category)
    .filter((entry) => !options.letter || directoryLetter(entry.name) === options.letter)
    .filter((entry) => { const text = fold(`${entry.name} ${entry.description} ${entry.url}`); return words.every((word) => text.includes(word)); })
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
}

export const REGISTRY_URL = "https://registry.modelcontextprotocol.io/v0/servers";
export const REGISTRY_PAGE_SIZE = 30;

export type RegistryServer = { id: string; title: string; description: string; version: string; link: string | null; remote: boolean };

const text = (value: unknown, max: number) => typeof value === "string" ? value.replace(/\s+/gu, " ").trim().slice(0, max) : "";

/** Only plain https links are opened from the public registry; anything else is shown without a link. */
export const safeExternalLink = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
};

/** One page of the official registry response reduced to what the list shows; malformed rows are dropped. */
export function parseRegistryPage(payload: unknown): { servers: RegistryServer[]; nextCursor: string | null } {
  const record = typeof payload === "object" && payload !== null ? payload as Record<string, unknown> : {};
  const rows = Array.isArray(record.servers) ? record.servers : [];
  const servers: RegistryServer[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const server = typeof row === "object" && row !== null ? (row as Record<string, unknown>).server : null;
    if (typeof server !== "object" || server === null) continue;
    const data = server as Record<string, unknown>;
    const id = text(data.name, 200);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const repository = typeof data.repository === "object" && data.repository !== null ? (data.repository as Record<string, unknown>).url : null;
    servers.push({
      id,
      title: text(data.title, 120) || id,
      description: text(data.description, 300),
      version: text(data.version, 40),
      link: safeExternalLink(data.websiteUrl) ?? safeExternalLink(repository),
      remote: Array.isArray(data.remotes) && data.remotes.length > 0,
    });
  }
  const metadata = typeof record.metadata === "object" && record.metadata !== null ? record.metadata as Record<string, unknown> : {};
  const nextCursor = typeof metadata.nextCursor === "string" && metadata.nextCursor ? metadata.nextCursor : null;
  return { servers, nextCursor };
}

export function registryPageUrl(query: string, cursor: string | null) {
  const params = new URLSearchParams({ limit: String(REGISTRY_PAGE_SIZE), version: "latest" });
  if (query.trim()) params.set("search", query.trim().slice(0, 80));
  if (cursor) params.set("cursor", cursor);
  return `${REGISTRY_URL}?${params.toString()}`;
}
