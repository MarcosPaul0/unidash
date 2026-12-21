import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useFetchIndicators } from ".";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import { useCourseStore } from "@unidash/store/course.store";

const INDICATORS = { "2024": { total: 10 } };

describe("useFetchIndicators", () => {
  beforeEach(() => resetStores());

  it("WEB-16 reports no courses without fetching", async () => {
    const fetchIndicators = vi.fn();

    const { result } = renderHook(() => useFetchIndicators({ fetchIndicators }));

    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(result.current).toMatchObject({ hasCourses: false, courseIsSelected: false, hasIndicator: false, indicators: null });
    expect(fetchIndicators).not.toHaveBeenCalled();
  });

  it("WEB-16 reports no course selected without fetching", async () => {
    signIn("admin", { courses: [makeCourse()] });
    const fetchIndicators = vi.fn();

    const { result } = renderHook(() => useFetchIndicators({ fetchIndicators }));

    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(result.current).toMatchObject({ hasCourses: true, courseIsSelected: false, hasIndicator: false });
    expect(fetchIndicators).not.toHaveBeenCalled();
  });

  it("WEB-16 fetches the indicators of the active course with empty period filters", async () => {
    signIn("admin", { activeCourse: makeCourse({ id: "course-9" }) });
    const fetchIndicators = vi.fn().mockResolvedValue(INDICATORS);

    const { result } = renderHook(() => useFetchIndicators({ fetchIndicators }));

    expect(result.current.isFetching).toBe(true);
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(result.current).toMatchObject({ indicators: INDICATORS, hasIndicator: true, courseIsSelected: true, hasCourses: true });
    expect(fetchIndicators).toHaveBeenCalledWith("course-9", { semester: null, yearFrom: null, yearTo: null });
  });

  it("WEB-16 reports no indicators when the fetch fails", async () => {
    signIn("admin", { activeCourse: makeCourse() });
    const fetchIndicators = vi.fn().mockRejectedValue(new Error("500"));

    const { result } = renderHook(() => useFetchIndicators({ fetchIndicators }));

    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(result.current).toMatchObject({ indicators: null, hasIndicator: false, courseIsSelected: true });
  });

  it("WEB-16 fetches again when the active course changes", async () => {
    const first = makeCourse({ id: "course-1" });
    const second = makeCourse({ id: "course-2" });
    signIn("admin", { activeCourse: first, courses: [first, second] });
    const fetchIndicators = vi.fn().mockImplementation(async (id: string) => ({ id }));

    const { result } = renderHook(() => useFetchIndicators({ fetchIndicators }));
    await waitFor(() => expect(result.current.indicators).toEqual({ id: "course-1" }));

    useCourseStore.getState().setActiveCourse(second);

    await waitFor(() => expect(result.current.indicators).toEqual({ id: "course-2" }));
  });
});
