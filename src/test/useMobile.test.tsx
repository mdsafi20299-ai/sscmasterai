import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { useIsMobile } from "@/hooks/use-mobile";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("updates mobile state when the viewport crosses the breakpoint and cleans up", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  let listener: (() => void) | undefined;
  const removeEventListener = vi.fn();
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    addEventListener: vi.fn((_event, callback) => { listener = callback; }),
    removeEventListener,
  })));
  vi.spyOn(window, "innerWidth", "get").mockReturnValue(384);
  const container = document.createElement("div");
  const root = createRoot(container);
  let mobile: boolean | undefined;
  function Probe() { mobile = useIsMobile(); return null; }
  act(() => root.render(<Probe />));
  expect(mobile).toBe(true);
  vi.spyOn(window, "innerWidth", "get").mockReturnValue(1024);
  act(() => listener?.());
  expect(mobile).toBe(false);
  act(() => root.unmount());
  expect(removeEventListener).toHaveBeenCalledWith("change", listener);
  vi.unstubAllGlobals();
});