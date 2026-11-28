import type { Json } from "@/integrations/supabase/types";

export const GRAPHICS_ASSET_BUCKET = "skill-graphics-assets";
export const GRAPHICS_CANVAS_WIDTH = 1080;
export const GRAPHICS_CANVAS_HEIGHT = 1080;
export const GRAPHICS_IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const GRAPHICS_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toJson = (value: unknown): Json => JSON.parse(JSON.stringify(value)) as Json;

export const emptyGraphicsCanvas = (): Json => ({
  version: "6.9.1",
  width: GRAPHICS_CANVAS_WIDTH,
  height: GRAPHICS_CANVAS_HEIGHT,
  objects: [],
});

export const serializeGraphicsCanvas = (value: unknown): Json => {
  if (!isRecord(value)) return emptyGraphicsCanvas();
  const objects = Array.isArray(value.objects) ? value.objects.filter(isRecord).map((object) => {
    if (typeof object.type !== "string" || object.type.toLowerCase() !== "image") return object;
    return { ...object, src: "", crossOrigin: "anonymous" };
  }) : [];
  return toJson({
    ...value,
    width: GRAPHICS_CANVAS_WIDTH,
    height: GRAPHICS_CANVAS_HEIGHT,
    objects,
  });
};

export const graphicsImagePaths = (value: Json | null | undefined, userId: string): string[] => {
  if (!isRecord(value) || !Array.isArray(value.objects)) return [];
  const ownPrefix = `${userId}/`;
  return [...new Set(value.objects.flatMap((object) => {
    if (!isRecord(object) || typeof object.type !== "string" || object.type.toLowerCase() !== "image") return [];
    if (typeof object.assetPath !== "string" || !object.assetPath.startsWith(ownPrefix)) return [];
    return [object.assetPath];
  }))];
};

export const attachGraphicsImageUrls = (value: Json, signedUrls: Readonly<Record<string, string>>): Json => {
  if (!isRecord(value) || !Array.isArray(value.objects)) return value;
  return toJson({
    ...value,
    objects: value.objects.map((object) => {
      if (!isRecord(object) || typeof object.type !== "string" || object.type.toLowerCase() !== "image") return object;
      const signedUrl = typeof object.assetPath === "string" ? signedUrls[object.assetPath] : undefined;
      return { ...object, src: signedUrl ?? "", crossOrigin: "anonymous" };
    }),
  });
};

export const graphicsPngFilename = (skillId: string): string => {
  const safeId = skillId.replace(/[^a-z0-9-]/gi, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return `${safeId || "skill"}-design.png`;
};