import { TeacherByCourseResponse } from "@repo/shared/responses/teacherCourse.response";

export interface TeacherRoleMenuProps {
  teacherCourse: TeacherByCourseResponse["teacherCourses"];
}
