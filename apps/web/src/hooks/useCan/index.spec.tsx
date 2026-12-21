import { beforeEach, describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import { useCan } from ".";
import { makeCourse, makeTeacherCourse, resetStores, signIn } from "@unidash/test/session";

const can = (...args: Parameters<typeof useCan>) => renderHook(() => useCan(...args)).result.current;

describe("useCan", () => {
  beforeEach(() => resetStores());

  it("WEB-15 returns false for an unauthenticated user", () => {
    expect(can(["admin", "teacher", "student"])).toBe(false);
  });

  it("WEB-15 returns false for a role that is not allowed", () => {
    signIn("student");

    expect(can(["admin", "teacher"])).toBe(false);
  });

  it("WEB-15 returns true for an allowed admin even with teacher roles to validate and no course", () => {
    signIn("admin");

    expect(can(["admin"], ["courseManagerTeacher"])).toBe(true);
  });

  it("WEB-15 returns true for an allowed teacher when there are no teacher roles to validate", () => {
    signIn("teacher");

    expect(can(["teacher"])).toBe(true);
    expect(can(["teacher"], [])).toBe(true);
  });

  it("WEB-15 returns false for a teacher with roles to validate and no active course", () => {
    signIn("teacher", { teacherCourses: [makeTeacherCourse("course-1", "courseManagerTeacher")] });

    expect(can(["teacher"], ["courseManagerTeacher"])).toBe(false);
  });

  it("WEB-15 returns false for a teacher who is not in the active course", () => {
    signIn("teacher", {
      activeCourse: makeCourse({ id: "course-2" }),
      teacherCourses: [makeTeacherCourse("course-1", "courseManagerTeacher")],
    });

    expect(can(["teacher"], ["courseManagerTeacher"])).toBe(false);
  });

  it("WEB-15 returns true only when the teacher role in the active course is allowed", () => {
    signIn("teacher", {
      activeCourse: makeCourse({ id: "course-1" }),
      teacherCourses: [
        makeTeacherCourse("course-2", "courseManagerTeacher"),
        makeTeacherCourse("course-1", "internshipManagerTeacher"),
      ],
    });

    expect(can(["teacher"], ["internshipManagerTeacher", "courseManagerTeacher"])).toBe(true);
    expect(can(["teacher"], ["courseManagerTeacher"])).toBe(false);
  });
});
