import { UserRole } from "./admin.response";
import { TeacherRole } from "./teacherCourse.response";

export interface TeacherCourseSessionResponse {
  id: string;
  teacherRole: TeacherRole;
  teacherId: string;
  courseId: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherResponse {
  teacher: {
    id: string;
    name: string;
    email: string;
    password: string;
    role: UserRole;
    accountActivatedAt?: string | null;
    createdAt: string;
    updatedAt?: string | null;
    isActive: boolean;
  };
  teacherCourses: TeacherCourseSessionResponse[];
}

export interface TeachersResponse {
  teachers: TeacherResponse["teacher"][];
  totalItems: number;
  totalPages: number;
}
