export const STUDENT_TYPE = {
  incomingStudent: "incomingStudent",
  outgoingStudent: "outgoingStudent",
  regularStudent: "regularStudent",
} as const;

export type StudentType = (typeof STUDENT_TYPE)[keyof typeof STUDENT_TYPE];
