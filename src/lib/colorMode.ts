export type ColorMode = "light" | "dark";

export const COLOR_MODE_CHANGE_EVENT = "ssc-color-mode-change";
const COLOR_MODE_KEY = "ssc-color-mode";

const isColorMode = (value: string | null): value is ColorMode => value === "light" || value === "dark";

export const hasExplicitColorMode = (): boolean => {
  try {
    return isColorMode(localStorage.getItem(COLOR_MODE_KEY))
      || isColorMode(localStorage.getItem("ssc-theme"))
      || localStorage.getItem("ssc-dark-mode") === "1";
  } catch {
    return false;
  }
};

export const readColorMode = (): ColorMode => {
  try {
    const saved = localStorage.getItem(COLOR_MODE_KEY);
    if (isColorMode(saved)) return saved;

    const legacyTheme = localStorage.getItem("ssc-theme");
    if (isColorMode(legacyTheme)) return legacyTheme;

    if (localStorage.getItem("ssc-dark-mode") === "1") return "dark";
  } catch {
    // Use the required dark default when browser storage is unavailable.
  }
  return "dark";
};

export const applyColorMode = (mode: ColorMode): void => {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", mode === "dark");
  document.documentElement.dataset.colorMode = mode;
};

export const saveColorMode = (mode: ColorMode): void => {
  applyColorMode(mode);
  try {
    localStorage.setItem(COLOR_MODE_KEY, mode);
    localStorage.setItem("ssc-theme", mode);
    localStorage.setItem("ssc-dark-mode", mode === "dark" ? "1" : "0");
  } catch {
    // The current page still reflects the selection if storage is unavailable.
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(COLOR_MODE_CHANGE_EVENT));
};

export const initializeColorMode = (): ColorMode => {
  const mode = readColorMode();
  applyColorMode(mode);
  return mode;
};