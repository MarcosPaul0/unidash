import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useSemestersChartConfiguration } from ".";

const config = (indicatorsData?: { hasDataInFirstSemester?: boolean; hasDataInSecondSemester?: boolean }) =>
  renderHook(() => useSemestersChartConfiguration({ indicatorsData } as never)).result.current;

describe("useSemestersChartConfiguration", () => {
  it("WEB-17 stacks the two semester bars with flat inner corners when both have data", () => {
    expect(config({ hasDataInFirstSemester: true, hasDataInSecondSemester: true })).toEqual({
      firstSemesterRadius: [0, 0, 8, 8],
      secondSemesterRadius: [8, 8, 0, 0],
    });
  });

  it("WEB-17 rounds every corner of a semester bar that stands alone", () => {
    expect(config({ hasDataInFirstSemester: true, hasDataInSecondSemester: false })).toEqual({
      firstSemesterRadius: [8, 8, 8, 8],
      secondSemesterRadius: [8, 8, 0, 0],
    });
    expect(config()).toEqual({ firstSemesterRadius: [8, 8, 8, 8], secondSemesterRadius: [8, 8, 8, 8] });
  });
});
