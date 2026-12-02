import { useCallback, useEffect, useState } from "react";
import { COLOR_MODE_CHANGE_EVENT, readColorMode, saveColorMode, type ColorMode } from "@/lib/colorMode";

export const useColorMode = () => {
  const [colorMode, setColorModeState] = useState<ColorMode>(readColorMode);

  useEffect(() => {
    const syncColorMode = () => setColorModeState(readColorMode());
    window.addEventListener(COLOR_MODE_CHANGE_EVENT, syncColorMode);
    window.addEventListener("storage", syncColorMode);
    return () => {
      window.removeEventListener(COLOR_MODE_CHANGE_EVENT, syncColorMode);
      window.removeEventListener("storage", syncColorMode);
    };
  }, []);

  const setColorMode = useCallback((mode: ColorMode) => {
    saveColorMode(mode);
    setColorModeState(mode);
  }, []);

  return { colorMode, isDark: colorMode === "dark", setColorMode };
};