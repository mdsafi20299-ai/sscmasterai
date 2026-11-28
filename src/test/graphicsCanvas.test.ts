import { describe, expect, it } from "vitest";
import {
  attachGraphicsImageUrls,
  emptyGraphicsCanvas,
  graphicsImagePaths,
  graphicsPngFilename,
  serializeGraphicsCanvas,
} from "@/lib/graphicsCanvas";

describe("graphics canvas project data", () => {
  it("keeps edited objects in a fixed 1080-square document", () => {
    const saved = serializeGraphicsCanvas({
      version: "6.9.1",
      width: 720,
      height: 720,
      objects: [{ type: "Rect", studioObjectId: "shape-1", left: 164, top: 92, fill: "hsl(217 91% 55%)" }],
    });

    expect(saved).toMatchObject({
      width: 1080,
      height: 1080,
      objects: [{ studioObjectId: "shape-1", left: 164, top: 92 }],
    });
  });

  it("stores private image paths without persisting signed URLs", () => {
    const saved = serializeGraphicsCanvas({
      width: 1080,
      height: 1080,
      objects: [{ type: "Image", assetPath: "user-a/graphic/asset.webp", src: "https://temporary-signed.example/image" }],
    });

    expect(saved).toMatchObject({ objects: [{ assetPath: "user-a/graphic/asset.webp", src: "" }] });
  });

  it("only signs image paths inside the current owner's folder", () => {
    const canvas = serializeGraphicsCanvas({
      objects: [
        { type: "Image", assetPath: "user-a/graphic/first.webp" },
        { type: "Image", assetPath: "user-a/graphic/first.webp" },
        { type: "Image", assetPath: "user-b/graphic/private.webp" },
        { type: "Rect", assetPath: "user-a/graphic/not-an-image.webp" },
      ],
    });

    expect(graphicsImagePaths(canvas, "user-a")).toEqual(["user-a/graphic/first.webp"]);
    expect(graphicsImagePaths(canvas, "user-b")).toEqual(["user-b/graphic/private.webp"]);
  });

  it("hydrates only permitted image sources and never reloads unsigned external URLs", () => {
    const stored = serializeGraphicsCanvas({
      objects: [
        { type: "Image", assetPath: "user-a/graphic/own.webp", src: "https://old-signed.example/old" },
        { type: "Image", src: "https://untrusted.example/pixel" },
        { type: "Rect", fill: "hsl(217 91% 55%)" },
      ],
    });
    const hydrated = attachGraphicsImageUrls(stored, { "user-a/graphic/own.webp": "https://fresh-signed.example/image" });

    expect(hydrated).toMatchObject({ objects: [
      { assetPath: "user-a/graphic/own.webp", src: "https://fresh-signed.example/image" },
      { src: "" },
      { fill: "hsl(217 91% 55%)" },
    ] });
  });

  it("provides a blank 1080-square canvas and a safe PNG filename", () => {
    expect(emptyGraphicsCanvas()).toMatchObject({ width: 1080, height: 1080, objects: [] });
    expect(graphicsPngFilename("graphic-design/skill")).toBe("graphic-design-skill-design.png");
    expect(graphicsPngFilename("///")).toBe("skill-design.png");
  });
});