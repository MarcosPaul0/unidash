export const TEACHER_ROLE = {
  internshipManagerTeacher: "internshipManagerTeacher",
  courseManagerTeacher: "courseManagerTeacher",
  workCompletionManagerTeacher: "workCompletionManagerTeacher",
  complementaryActivitiesManagerTeacher:
    "complementaryActivitiesManagerTeacher",
  extensionsActivitiesManagerTeacher: "extensionsActivitiesManagerTeacher",
  normalTeacher: "normalTeacher",
} as const;

export type TeacherRole = (typeof TEACHER_ROLE)[keyof typeof TEACHER_ROLE];
