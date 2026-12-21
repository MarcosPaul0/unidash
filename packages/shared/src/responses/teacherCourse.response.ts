import { UserRole } from "./admin.response";

import { TEACHER_ROLE, type TeacherRole } from "../constants/teacher-role";
export { TEACHER_ROLE, type TeacherRole };

export interface TeacherByCourseResponse {
  teacherCourses: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: string;
    accountActivatedAt: string;
    teacherRole: TeacherRole;
    teacherId: string;
    courseId: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface TeachersByCourseResponse {
  teacherCourses: TeacherByCourseResponse["teacherCourses"][];
  totalItems: number;
  totalPages: number;
}
