import { beforeEach, describe, expect, it } from "vitest";
import { useCourseStore } from "./course.store";
import { makeCourse, resetStores } from "@unidash/test/session";

describe("course store", () => {
  beforeEach(() => resetStores());

  it("WEB-14 setCourses stores the courses without selecting one", () => {
    const courses = [makeCourse(), makeCourse({ id: "course-2", name: "Matemática" })];

    useCourseStore.getState().setCourses(courses);

    expect(useCourseStore.getState()).toMatchObject({ courses, activeCourse: null });
  });

  it("WEB-14 setActiveCourse selects a course and clearActiveCourse unselects it", () => {
    const course = makeCourse();

    useCourseStore.getState().setActiveCourse(course);
    expect(useCourseStore.getState().activeCourse).toEqual(course);

    useCourseStore.getState().clearActiveCourse();
    expect(useCourseStore.getState().activeCourse).toBeNull();
  });
});
