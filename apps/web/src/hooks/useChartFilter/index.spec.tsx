import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useChartFilter } from ".";

const INITIAL = { total: 0 };
const INDICATORS = { "2022": { total: 1 }, "2023": { total: 2 }, "2024": { total: 3 } };

describe("useChartFilter", () => {
  it("WEB-17 lists the years newest first and selects the newest", () => {
    const { result } = renderHook(() => useChartFilter({ indicators: INDICATORS, initialData: INITIAL }));

    expect(result.current.filterOptions).toEqual([
      { label: "2024", value: "2024" },
      { label: "2023", value: "2023" },
      { label: "2022", value: "2022" },
    ]);
    expect(result.current.activeFilterOption).toBe("2024");
    expect(result.current.indicatorsData).toEqual({ total: 3 });
  });

  it("WEB-17 changeFilterOption shows the data of the chosen year", () => {
    const { result } = renderHook(() => useChartFilter({ indicators: INDICATORS, initialData: INITIAL }));

    act(() => result.current.changeFilterOption("2022"));

    expect(result.current.activeFilterOption).toBe("2022");
    expect(result.current.indicatorsData).toEqual({ total: 1 });
  });

  it("WEB-17 returns the initial data and no options without indicators", () => {
    const { result } = renderHook(() => useChartFilter({ indicators: undefined, initialData: INITIAL }));

    expect(result.current).toMatchObject({ indicatorsData: INITIAL, activeFilterOption: null, filterOptions: [] });
  });

  it("WEB-17 returns the initial data when the indicators are empty", () => {
    const { result } = renderHook(() => useChartFilter({ indicators: {}, initialData: INITIAL }));

    expect(result.current).toMatchObject({ indicatorsData: INITIAL, activeFilterOption: null });
  });
});
