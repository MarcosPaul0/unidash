import z from "zod";
import { SEMESTER } from "./courseStudentsData.dto";
import { Validator } from "../utils/validator.util";

import { EMPLOYMENT_TYPE, type EmploymentType } from "../constants/employment-type";
export { EMPLOYMENT_TYPE, type EmploymentType };

export const courseInternshipDataDtoSchema = z.object({
  year: z
    .transform(Number)
    .pipe(z.number().int().min(0).max(new Date().getFullYear())),
  semester: z.enum(SEMESTER),
  studentMatriculation: z.string().min(10).max(10),
  // Opcional: o campo vazio do formulário vira null.
  enterpriseCnpj: z
    .string()
    .nullable()
    .transform((cnpj) => cnpj || null)
    .pipe(z.string().min(14).max(14).nullable()),
  role: z.string().min(1).max(60),
  conclusionTimeInDays: z
    .transform(Number)
    .pipe(z.number().int().min(0).max(1000)),
  employmentType: z.enum(EMPLOYMENT_TYPE),
  cityId: z.uuid(),
  advisorId: z.uuid(),
});

export type RegisterCourseInternshipDataDto = z.infer<
  typeof courseInternshipDataDtoSchema
>;

export type UpdateCourseInternshipDataDto = z.infer<
  typeof courseInternshipDataDtoSchema
>;

export const filterCourseInternshipDataDtoSchema = z
  .object({
    year: Validator.validateOptionalYear(),
    semester: z.enum(SEMESTER).optional(),
  })
  .optional();

export type FilterCourseInternshipDataDto = z.infer<
  typeof filterCourseInternshipDataDtoSchema
>;
