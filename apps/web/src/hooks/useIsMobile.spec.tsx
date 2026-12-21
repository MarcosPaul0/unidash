import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useIsMobile } from "./useIsMobile";

function stubViewport(width: number) {
  const listeners = new Set<() => void>();
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      media: query,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    }))
  );
  return {
    resize(next: number) {
      vi.stubGlobal("innerWidth", next);
      listeners.forEach((fn) => fn());
    },
    listeners,
  };
}

describe("useIsMobile", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("WEB-17 returns true below 768px and false from 768px", () => {
    stubViewport(767);
    expect(renderHook(() => useIsMobile()).result.current).toBe(true);

    stubViewport(768);
    expect(renderHook(() => useIsMobile()).result.current).toBe(false);
  });

  it("WEB-17 follows the viewport when the media query changes and stops listening on unmount", () => {
    const viewport = stubViewport(1024);
    const { result, unmount } = renderHook(() => useIsMobile());
    expect(window.matchMedia).toHaveBeenCalledWith("(max-width: 767px)");

    act(() => viewport.resize(500));
    expect(result.current).toBe(true);

    unmount();
    expect(viewport.listeners.size).toBe(0);
  });
});
