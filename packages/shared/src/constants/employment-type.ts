export const EMPLOYMENT_TYPE = {
  employmentContract: "employmentContract",
  independentContractor: "independentContractor",
  internship: "internship",
} as const;

export type EmploymentType =
  (typeof EMPLOYMENT_TYPE)[keyof typeof EMPLOYMENT_TYPE];
