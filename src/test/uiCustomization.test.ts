import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_UI_CUSTOMIZATION, parseUICustomization, saveUICustomization } from "@/lib/uiCustomization";

afterEach(() => {
  localStorage.removeItem("ssc-ui-customization-v1");
  delete document.documentElement.dataset.rgbLight;
  delete document.documentElement.dataset.motion3d;
});

describe("UI customization", () => {
  it("defaults RGB lighting off and validates appearance choices", () => {
    expect(parseUICustomization(null)).toEqual(DEFAULT_UI_CUSTOMIZATION);
    expect(parseUICustomization({ rgbLight: true, fontFamily: "comic" }).fontFamily).toBe("app");
  });

  it("persists and applies explicit RGB and motion controls", () => {
    const saved = saveUICustomization({ rgbLight: true, motion3d: false });
    expect(saved.rgbLight).toBe(true);
    expect(saved.motion3d).toBe(false);
    expect(document.documentElement.dataset.rgbLight).toBe("on");
    expect(document.documentElement.dataset.motion3d).toBe("off");
  });
});