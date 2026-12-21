import { TeacherCourseSessionResponse } from "@repo/shared/responses/teacher.response";
import { Session } from "@unidash/store/auth.store";

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
}

export interface SessionResponse {
  session: Session;
  teacherCourses: TeacherCourseSessionResponse[];
}
