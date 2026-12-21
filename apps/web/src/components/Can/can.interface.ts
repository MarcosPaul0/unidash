import { UserRole } from "@repo/shared/responses/admin.response";
import { TeacherRole } from "@repo/shared/responses/teacherCourse.response";
import { ReactNode } from "react";

export interface CanProps {
  allowedRoles: UserRole[];
  allowedTeacherRoles?: TeacherRole[];
  children: ReactNode;
}
