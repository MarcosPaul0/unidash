import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useDebounce } from ".";

describe("useDebounce", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("WEB-17 returns the new value and calls onDebounce only after the delay", () => {
    const onDebounce = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce({ value, delay: 300, onDebounce }),
      { initialProps: { value: "a" } }
    );
    act(() => vi.advanceTimersByTime(300));
    onDebounce.mockClear();

    rerender({ value: "ab" });
    act(() => vi.advanceTimersByTime(299));
    expect(result.current).toBe("a");
    expect(onDebounce).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe("ab");
    expect(onDebounce).toHaveBeenCalledTimes(1);
  });

  it("WEB-17 keeps only the last value typed within the delay, 500ms by default", () => {
    const onDebounce = vi.fn();
    const { result, rerender } = renderHook(({ value }) => useDebounce({ value, onDebounce }), {
      initialProps: { value: "a" },
    });

    rerender({ value: "ab" });
    act(() => vi.advanceTimersByTime(400));
    rerender({ value: "abc" });
    act(() => vi.advanceTimersByTime(499));
    expect(result.current).toBe("a");

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe("abc");
    expect(onDebounce).toHaveBeenCalledTimes(1);
  });
});
