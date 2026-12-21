export const USER_ROLE = {
  teacher: "teacher",
  student: "student",
  admin: "admin",
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];
