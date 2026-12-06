import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useIsMobile } from "@/hooks/use-mobile";

afterEach(() => vi.restoreAllMocks());

it("updates mobile state when the viewport crosses the breakpoint and cleans up", () => {
  let listener: (() => void) | undefined;
  const removeEventListener = vi.fn();
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    addEventListener: vi.fn((_event, callback) => { listener = callback; }),
    removeEventListener,
  })));
  vi.spyOn(window, "innerWidth", "get").mockReturnValue(384);
  const { result, unmount } = renderHook(() => useIsMobile());
  expect(result.current).toBe(true);
  vi.spyOn(window, "innerWidth", "get").mockReturnValue(1024);
  act(() => listener?.());
  expect(result.current).toBe(false);
  unmount();
  expect(removeEventListener).toHaveBeenCalledWith("change", listener);
  vi.unstubAllGlobals();
});