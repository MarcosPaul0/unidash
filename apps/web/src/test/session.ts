import type { CourseResponse } from "@repo/shared/responses/course.response";
import type { TeacherCourseSessionResponse } from "@repo/shared/responses/teacher.response";
import type { TeacherRole } from "@repo/shared/responses/teacherCourse.response";
import type { UserRole } from "@repo/shared/responses/admin.response";
import { useAuthStore } from "@unidash/store/auth.store";
import { useCourseStore } from "@unidash/store/course.store";

export type Course = CourseResponse["course"];

export function makeCourse(overrides: Partial<Course> = {}): Course {
  return {
    id: "course-1",
    name: "Ciência da Computação",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makeTeacherCourse(
  courseId: string,
  teacherRole: TeacherRole
): TeacherCourseSessionResponse {
  return {
    id: `teacher-course-${courseId}`,
    teacherRole,
    teacherId: "teacher-1",
    courseId,
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  };
}

/** Zera as stores de sessão e curso. */
export function resetStores() {
  useAuthStore.setState({
    session: null,
    teacherCourses: [],
    isAuthenticated: false,
  });
  useCourseStore.setState({ courses: [], activeCourse: null });
}

/** Autentica um usuário com o papel dado e, opcionalmente, seleciona um curso. */
export function signIn(
  role: UserRole,
  {
    teacherCourses = [],
    activeCourse = null,
    courses = activeCourse ? [activeCourse] : [],
  }: {
    teacherCourses?: TeacherCourseSessionResponse[];
    activeCourse?: Course | null;
    courses?: Course[];
  } = {}
) {
  useAuthStore.getState().setSession(
    {
      id: "user-1",
      name: "Maria Souza",
      email: "maria@unidash.com",
      role,
      createdAt: "2024-01-01T00:00:00.000Z",
    } as never,
    teacherCourses
  );
  useCourseStore.setState({ courses, activeCourse });
}
