import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hasExplicitColorMode, initializeColorMode, readColorMode, saveColorMode } from "@/lib/colorMode";

const COLOR_KEYS = ["ssc-color-mode", "ssc-theme", "ssc-dark-mode"];

describe("global color mode", () => {
  beforeEach(() => {
    COLOR_KEYS.forEach((key) => localStorage.removeItem(key));
    document.documentElement.classList.remove("dark");
    delete document.documentElement.dataset.colorMode;
  });

  afterEach(() => {
    COLOR_KEYS.forEach((key) => localStorage.removeItem(key));
    document.documentElement.classList.remove("dark");
    delete document.documentElement.dataset.colorMode;
  });

  it("starts in dark mode when no user preference exists", () => {
    expect(readColorMode()).toBe("dark");
    expect(hasExplicitColorMode()).toBe(false);
    expect(initializeColorMode()).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("applies and keeps an explicitly selected light mode", () => {
    saveColorMode("light");
    expect(readColorMode()).toBe("light");
    expect(hasExplicitColorMode()).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.dataset.colorMode).toBe("light");
  });

  it("continues to honor the previous home-menu theme choice", () => {
    localStorage.setItem("ssc-theme", "light");
    expect(readColorMode()).toBe("light");
    expect(hasExplicitColorMode()).toBe(true);
  });
});