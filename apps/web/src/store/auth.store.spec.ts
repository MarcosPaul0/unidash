import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "./auth.store";
import { resetStores } from "@unidash/test/session";

const SESSION = { id: "teacher-1", name: "João", role: "teacher" } as never;
const TEACHER_COURSES = [{ id: "tc-1", courseId: "course-1", teacherRole: "normalTeacher" }] as never;

describe("auth store", () => {
  beforeEach(() => resetStores());

  it("WEB-14 starts unauthenticated with no session", () => {
    expect(useAuthStore.getState()).toMatchObject({ session: null, teacherCourses: [], isAuthenticated: false });
  });

  it("WEB-14 setSession stores the user and the teacher courses and authenticates", () => {
    useAuthStore.getState().setSession(SESSION, TEACHER_COURSES);

    expect(useAuthStore.getState()).toMatchObject({
      session: SESSION,
      teacherCourses: TEACHER_COURSES,
      isAuthenticated: true,
    });
  });

  it("WEB-14 clearSession removes the user and unauthenticates", () => {
    useAuthStore.getState().setSession(SESSION, TEACHER_COURSES);

    useAuthStore.getState().clearSession();

    expect(useAuthStore.getState()).toMatchObject({ session: null, isAuthenticated: false });
  });
});
