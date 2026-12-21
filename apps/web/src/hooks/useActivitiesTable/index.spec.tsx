import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useActivitiesTable } from ".";

const data = {
  "2023": { data: [{ type: "monitoring", total: 2 }, { type: "tutoring", total: 5 }] },
  "2024": { data: [{ type: "monitoring", total: 4 }, { type: "tutoring", total: 1 }] },
};

describe("useActivitiesTable", () => {
  it("WEB-17 groups the totals of each activity by year, with its label", () => {
    const { result } = renderHook(() =>
      useActivitiesTable({ data: data as never, labels: { monitoring: "Monitoria" } })
    );

    expect(result.current.activities.map(([year]) => year)).toEqual(["2023", "2024"]);
    expect(result.current.activitiesByYear).toEqual([
      { activity: "Monitoria", activitiesByYear: [2, 4] },
      { activity: "tutoring", activitiesByYear: [5, 1] },
    ]);
  });

  it("WEB-17 returns no rows without data", () => {
    const { result } = renderHook(() => useActivitiesTable({ data: undefined, labels: {} }));

    expect(result.current).toEqual({ activities: [], activitiesByYear: [] });
  });
});
