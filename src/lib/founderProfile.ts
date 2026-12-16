export type FounderProject = {
  name: string;
  description: string;
  status: string;
};

export type FounderJourney = {
  platform: string;
  credits: string;
  estimatedValue: string;
  period: string;
  category: string;
  audience: string;
  market: string;
};

export type FounderProfile = {
  name: string;
  banglaName: string;
  title: string;
  position: string;
  country: string;
  location: string;
  industry: string;
  biography: string;
  vision: string;
  mission: string;
  message: string;
  interests: string[];
  projects: FounderProject[];
  journey: FounderJourney;
};

const text = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const textList = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean).slice(0, 40) : [];

export function parseFounderProfile(value: unknown): FounderProfile | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (!text(row.name).trim() || !text(row.biography).trim()) return null;
  const journey = row.journey && typeof row.journey === "object" && !Array.isArray(row.journey) ? row.journey as Record<string, unknown> : {};
  const projects = Array.isArray(row.projects) ? row.projects.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const project = item as Record<string, unknown>;
    const name = text(project.name).trim();
    if (!name) return [];
    return [{ name: name.slice(0, 120), description: text(project.description).slice(0, 1000), status: text(project.status, "Concept").slice(0, 80) }];
  }).slice(0, 30) : [];
  return {
    name: text(row.name).slice(0, 120),
    banglaName: text(row.banglaName).slice(0, 120),
    title: text(row.title).slice(0, 180),
    position: text(row.position).slice(0, 180),
    country: text(row.country).slice(0, 100),
    location: text(row.location).slice(0, 160),
    industry: text(row.industry).slice(0, 180),
    biography: text(row.biography).slice(0, 8000),
    vision: text(row.vision).slice(0, 3000),
    mission: text(row.mission).slice(0, 3000),
    message: text(row.message).slice(0, 5000),
    interests: textList(row.interests),
    projects,
    journey: {
      platform: text(journey.platform).slice(0, 100),
      credits: text(journey.credits).slice(0, 100),
      estimatedValue: text(journey.estimatedValue).slice(0, 100),
      period: text(journey.period).slice(0, 100),
      category: text(journey.category).slice(0, 100),
      audience: text(journey.audience).slice(0, 100),
      market: text(journey.market).slice(0, 100),
    },
  };
}
