import z from "zod";
import { SEMESTER } from "./courseStudentsData.dto";
import { Validator } from "../utils/validator.util";

import { WORK_EXPECTATION, type WorkExpectation, HIGH_SCHOOL_DISCIPLINE, type HighSchoolDiscipline, AFFINITY_LEVEL, type AffinityLevel, ASSET, type Asset, COURSE_CHOICE_REASON, type CourseChoiceReason, HOBBY_OR_HABIT, type HobbyOrHabit, TECHNOLOGY, type Technology, UNIVERSITY_CHOICE_REASON, type UniversityChoiceReason, ENGLISH_PROFICIENCY_LEVEL, type EnglishProficiencyLevel, CURRENT_EDUCATION, type CurrentEducation } from "../constants/student-incoming-data";
export { WORK_EXPECTATION, type WorkExpectation, HIGH_SCHOOL_DISCIPLINE, type HighSchoolDiscipline, AFFINITY_LEVEL, type AffinityLevel, ASSET, type Asset, COURSE_CHOICE_REASON, type CourseChoiceReason, HOBBY_OR_HABIT, type HobbyOrHabit, TECHNOLOGY, type Technology, UNIVERSITY_CHOICE_REASON, type UniversityChoiceReason, ENGLISH_PROFICIENCY_LEVEL, type EnglishProficiencyLevel, CURRENT_EDUCATION, type CurrentEducation };

export const registerStudentIncomingDataDtoSchema = z.object({
  year: z
    .transform(Number)
    .pipe(z.number().int().min(0).max(new Date().getFullYear())),
  semester: z.enum(SEMESTER),
  workExpectation: z.enum(WORK_EXPECTATION),
  currentEducation: z.enum(CURRENT_EDUCATION),
  englishProficiencyLevel: z.enum(ENGLISH_PROFICIENCY_LEVEL),
  nocturnalPreference: z.boolean(),
  knowRelatedCourseDifference: z.boolean(),
  readPedagogicalProject: z.boolean(),
  affinityByDisciplines: z.array(
    z.object({
      affinityLevel: z.enum(AFFINITY_LEVEL),
      discipline: z.enum(HIGH_SCHOOL_DISCIPLINE),
    })
  ),
  cityId: z.uuid(),
  assets: z.array(z.enum(ASSET)),
  courseChoiceReasons: z.array(z.enum(COURSE_CHOICE_REASON)),
  hobbyOrHabits: z.array(z.enum(HOBBY_OR_HABIT)),
  technologies: z.array(z.enum(TECHNOLOGY)),
  universityChoiceReasons: z.array(z.enum(UNIVERSITY_CHOICE_REASON)),
});

export const registerStudentIncomingFromEmailDataDtoSchema = z.object({
  workExpectation: z.enum(WORK_EXPECTATION),
  currentEducation: z.enum(CURRENT_EDUCATION),
  englishProficiencyLevel: z.enum(ENGLISH_PROFICIENCY_LEVEL),
  nocturnalPreference: z.boolean(),
  knowRelatedCourseDifference: z.boolean(),
  readPedagogicalProject: z.boolean(),
  affinityByDisciplines: z.array(
    z.object({
      affinityLevel: z.enum(AFFINITY_LEVEL),
      discipline: z.enum(HIGH_SCHOOL_DISCIPLINE),
    })
  ),
  cityId: z.uuid(),
  assets: z.array(z.enum(ASSET)),
  courseChoiceReasons: z.array(z.enum(COURSE_CHOICE_REASON)),
  hobbyOrHabits: z.array(z.enum(HOBBY_OR_HABIT)),
  technologies: z.array(z.enum(TECHNOLOGY)),
  universityChoiceReasons: z.array(z.enum(UNIVERSITY_CHOICE_REASON)),
});

export type RegisterStudentIncomingDataDto = z.infer<
  typeof registerStudentIncomingDataDtoSchema
>;

export type RegisterStudentIncomingFromEmailDataDto = z.infer<
  typeof registerStudentIncomingFromEmailDataDtoSchema
>;

export const filterStudentIncomingDataDtoSchema = z
  .object({
    year: Validator.validateOptionalYear(),
    semester: z.enum(SEMESTER).optional(),
  })
  .optional();

export type FilterStudentIncomingDataDto = z.infer<
  typeof filterStudentIncomingDataDtoSchema
>;
