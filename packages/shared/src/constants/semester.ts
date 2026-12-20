export const SEMESTER = {
  first: "first",
  second: "second",
} as const;

export type Semester = (typeof SEMESTER)[keyof typeof SEMESTER];
