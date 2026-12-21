/* Tabela dos recursos CRUD para services/crudDataServices.spec.ts. */
import type { ZodObject, ZodRawShape, ZodType } from "zod";
import type { UNIDASH_API_ROUTES } from "@unidash/routes/unidashApi.routes";

type AnyService = object;
interface AnyBuilder {
  applyPagination(pagination: unknown): AnyBuilder;
  applyFilters(filters: unknown): AnyBuilder;
  build(): Record<string, unknown>;
}
interface Resource {
  resource: keyof typeof UNIDASH_API_ROUTES;
  CSService: AnyService;
  SSRService: AnyService;
  Builder: new () => AnyBuilder;
  schema: ZodObject<ZodRawShape>;
}
export interface CourseDataResource extends Resource {
  filterSchema: ZodType;
  validFilters?: Record<string, unknown>;
}
export interface TeacherDataResource extends Resource {
  hasGetAllForTeacher: boolean;
  registersWithCourse: boolean;
}
import { CourseActiveStudentsDataCSService } from "@unidash/services/courseActiveStudentsData/courseActiveStudentsData.cs.service";
import { CourseActiveStudentsDataSSRService } from "@unidash/services/courseActiveStudentsData/courseActiveStudentsData.ssr.service";
import { CourseActiveStudentsDataParamsBuilder } from "@unidash/services/courseActiveStudentsData/courseActiveStudentsDataParams.builder";
import { courseActiveStudentsDataDtoSchema, filterCourseActiveStudentsDataDtoSchema } from "@repo/shared/dtos/courseActiveStudentsData.dto";
import { CourseCompletionWorkDataCSService } from "@unidash/services/courseCompletionWorkData/courseCompletionWorkData.cs.service";
import { CourseCompletionWorkDataSSRService } from "@unidash/services/courseCompletionWorkData/courseCompletionWorkData.ssr.service";
import { CourseCompletionWorkDataParamsBuilder } from "@unidash/services/courseCompletionWorkData/courseCompletionWorkDataParams.builder";
import { courseCompletionWorkDataDtoSchema, filterCourseCompletionWorkDataDtoSchema } from "@repo/shared/dtos/courseCompletionWorkData.dto";
import { CourseCoordinationDataCSService } from "@unidash/services/courseCoordinationData/courseCoordinationData.cs.service";
import { CourseCoordinationDataSSRService } from "@unidash/services/courseCoordinationData/courseCoordinationData.ssr.service";
import { CourseCoordinationDataParamsBuilder } from "@unidash/services/courseCoordinationData/courseCoordinationDataParams.builder";
import { courseCoordinationDataDtoSchema, filterCourseCoordinationDataDtoSchema } from "@repo/shared/dtos/courseCoordinationData.dto";
import { CourseDepartureDataCSService } from "@unidash/services/courseDepartureData/courseDepartureData.cs.service";
import { CourseDepartureDataSSRService } from "@unidash/services/courseDepartureData/courseDepartureData.ssr.service";
import { CourseDepartureDataParamsBuilder } from "@unidash/services/courseDepartureData/courseDepartureDataParams.builder";
import { courseDepartureDataDtoSchema, filterCourseDepartureDataDtoSchema } from "@repo/shared/dtos/courseDepartureData.dto";
import { CourseExtensionActivitiesDataCSService } from "@unidash/services/courseExtensionActivitiesData/courseExtensionActivitiesData.cs.service";
import { CourseExtensionActivitiesDataSSRService } from "@unidash/services/courseExtensionActivitiesData/courseExtensionActivitiesData.ssr.service";
import { CourseExtensionActivitiesDataParamsBuilder } from "@unidash/services/courseExtensionActivitiesData/courseExtensionActivitiesDataParams.builder";
import { courseExtensionActivitiesDataDtoSchema, filterCourseExtensionActivitiesDataDtoSchema } from "@repo/shared/dtos/courseExtensionActivitiesData.dto";
import { CourseExtensionComplementaryActivitiesDataCSService } from "@unidash/services/courseExtensionComplementaryActivitiesData/courseExtensionComplementaryActivitiesData.cs.service";
import { CourseExtensionComplementaryActivitiesDataSSRService } from "@unidash/services/courseExtensionComplementaryActivitiesData/courseExtensionComplementaryActivitiesData.ssr.service";
import { CourseExtensionComplementaryActivitiesDataParamsBuilder } from "@unidash/services/courseExtensionComplementaryActivitiesData/courseExtensionComplementaryActivitiesDataParams.builder";
import { courseExtensionComplementaryActivitiesDataDtoSchema, filterCourseExtensionComplementaryActivitiesDataDtoSchema } from "@repo/shared/dtos/courseExtensionComplementaryActivitiesData.dto";
import { CourseInternshipDataCSService } from "@unidash/services/courseInternshipData/courseInternshipData.cs.service";
import { CourseInternshipDataSSRService } from "@unidash/services/courseInternshipData/courseInternshipData.ssr.service";
import { CourseInternshipDataParamsBuilder } from "@unidash/services/courseInternshipData/courseInternshipDataParams.builder";
import { courseInternshipDataDtoSchema, filterCourseInternshipDataDtoSchema } from "@repo/shared/dtos/courseInternshipData.dto";
import { CourseRegistrationLockDataCSService } from "@unidash/services/courseRegistrationLockData/courseRegistrationLockData.cs.service";
import { CourseRegistrationLockDataSSRService } from "@unidash/services/courseRegistrationLockData/courseRegistrationLockData.ssr.service";
import { CourseRegistrationLockDataParamsBuilder } from "@unidash/services/courseRegistrationLockData/courseRegistrationLockDataParams.builder";
import { courseRegistrationLockDataDtoSchema, filterCourseRegistrationLockDataDtoSchema } from "@repo/shared/dtos/courseRegistrationLockData.dto";
import { CourseSearchComplementaryActivitiesDataCSService } from "@unidash/services/courseSearchComplementaryActivitiesData/courseSearchComplementaryActivitiesData.cs.service";
import { CourseSearchComplementaryActivitiesDataSSRService } from "@unidash/services/courseSearchComplementaryActivitiesData/courseSearchComplementaryActivitiesData.ssr.service";
import { CourseSearchComplementaryActivitiesDataParamsBuilder } from "@unidash/services/courseSearchComplementaryActivitiesData/courseSearchComplementaryActivitiesDataParams.builder";
import { courseSearchComplementaryActivitiesDataDtoSchema, filterCourseSearchComplementaryActivitiesDataDtoSchema } from "@repo/shared/dtos/courseSearchComplementaryActivitiesData.dto";
import { CourseStudentsDataCSService } from "@unidash/services/courseStudentsData/courseStudentsData.cs.service";
import { CourseStudentsDataSSRService } from "@unidash/services/courseStudentsData/courseStudentsData.ssr.service";
import { CourseStudentsDataParamsBuilder } from "@unidash/services/courseStudentsData/courseStudentsDataParams.builder";
import { courseStudentsDataDtoSchema, filterCourseStudentsDataDtoSchema } from "@repo/shared/dtos/courseStudentsData.dto";
import { CourseTeacherWorkloadDataCSService } from "@unidash/services/courseTeacherWorkloadData/courseTeacherWorkloadData.cs.service";
import { CourseTeacherWorkloadDataSSRService } from "@unidash/services/courseTeacherWorkloadData/courseTeacherWorkloadData.ssr.service";
import { CourseTeacherWorkloadDataParamsBuilder } from "@unidash/services/courseTeacherWorkloadData/courseTeacherWorkloadDataParams.builder";
import { courseTeacherWorkloadDataDtoSchema, filterCourseTeacherWorkloadDataDtoSchema } from "@repo/shared/dtos/courseTeacherWorkloadData.dto";
import { CourseTeachingComplementaryActivitiesDataCSService } from "@unidash/services/courseTeachingComplementaryActivitiesData/courseTeachingComplementaryActivitiesData.cs.service";
import { CourseTeachingComplementaryActivitiesDataSSRService } from "@unidash/services/courseTeachingComplementaryActivitiesData/courseTeachingComplementaryActivitiesData.ssr.service";
import { CourseTeachingComplementaryActivitiesDataParamsBuilder } from "@unidash/services/courseTeachingComplementaryActivitiesData/courseTeachingComplementaryActivitiesDataParams.builder";
import { courseTeachingComplementaryActivitiesDataDtoSchema, filterCourseTeachingComplementaryActivitiesDataDtoSchema } from "@repo/shared/dtos/courseTeachingComplementaryActivitiesData.dto";
import { TeacherResearchAndExtensionProjectsDataCSService } from "@unidash/services/teacherResearchAndExtensionProjectsData/teacherResearchAndExtensionProjectsData.cs.service";
import { TeacherResearchAndExtensionProjectsDataSSRService } from "@unidash/services/teacherResearchAndExtensionProjectsData/teacherResearchAndExtensionProjectsData.ssr.service";
import { TeacherResearchAndExtensionProjectsDataParamsBuilder } from "@unidash/services/teacherResearchAndExtensionProjectsData/teacherResearchAndExtensionProjectsDataParams.builder";
import { registerTeacherResearchAndExtensionProjectsDataDtoSchema } from "@repo/shared/dtos/teacherResearchAndExtensionProjectsData.dto";
import { TeacherSupervisedCompletionWorkDataCSService } from "@unidash/services/teacherSupervisedCompletionWorkData/teacherSupervisedCompletionWorkData.cs.service";
import { TeacherSupervisedCompletionWorkDataSSRService } from "@unidash/services/teacherSupervisedCompletionWorkData/teacherSupervisedCompletionWorkData.ssr.service";
import { TeacherSupervisedCompletionWorkDataParamsBuilder } from "@unidash/services/teacherSupervisedCompletionWorkData/teacherSupervisedCompletionWorkDataParams.builder";
import { registerTeacherSupervisedCompletionWorkDataDtoSchema } from "@repo/shared/dtos/teacherSupervisedCompletionWorkData.dto";
import { TeacherTechnicalScientificProductionsDataCSService } from "@unidash/services/teacherTechnicalScientificProductionsData/teacherTechnicalScientificProductionsData.cs.service";
import { TeacherTechnicalScientificProductionsDataSSRService } from "@unidash/services/teacherTechnicalScientificProductionsData/teacherTechnicalScientificProductionsData.ssr.service";
import { TeacherTechnicalScientificProductionsDataParamsBuilder } from "@unidash/services/teacherTechnicalScientificProductionsData/teacherTechnicalScientificProductionsDataParams.builder";
import { registerTeacherTechnicalScientificProductionsDataDtoSchema } from "@repo/shared/dtos/teacherTechnicalScientificProductionsData.dto";

export const COURSE_DATA_RESOURCES: CourseDataResource[] = [
  { resource: "courseActiveStudentsData", CSService: CourseActiveStudentsDataCSService, SSRService: CourseActiveStudentsDataSSRService, Builder: CourseActiveStudentsDataParamsBuilder, schema: courseActiveStudentsDataDtoSchema, filterSchema: filterCourseActiveStudentsDataDtoSchema },
  { resource: "courseCompletionWorkData", CSService: CourseCompletionWorkDataCSService, SSRService: CourseCompletionWorkDataSSRService, Builder: CourseCompletionWorkDataParamsBuilder, schema: courseCompletionWorkDataDtoSchema, filterSchema: filterCourseCompletionWorkDataDtoSchema },
  { resource: "courseCoordinationData", CSService: CourseCoordinationDataCSService, SSRService: CourseCoordinationDataSSRService, Builder: CourseCoordinationDataParamsBuilder, schema: courseCoordinationDataDtoSchema, filterSchema: filterCourseCoordinationDataDtoSchema, validFilters: { year: "2024", yearFrom: null, yearTo: null, semester: "second" } },
  { resource: "courseDepartureData", CSService: CourseDepartureDataCSService, SSRService: CourseDepartureDataSSRService, Builder: CourseDepartureDataParamsBuilder, schema: courseDepartureDataDtoSchema, filterSchema: filterCourseDepartureDataDtoSchema },
  { resource: "courseExtensionActivitiesData", CSService: CourseExtensionActivitiesDataCSService, SSRService: CourseExtensionActivitiesDataSSRService, Builder: CourseExtensionActivitiesDataParamsBuilder, schema: courseExtensionActivitiesDataDtoSchema, filterSchema: filterCourseExtensionActivitiesDataDtoSchema },
  { resource: "courseExtensionComplementaryActivitiesData", CSService: CourseExtensionComplementaryActivitiesDataCSService, SSRService: CourseExtensionComplementaryActivitiesDataSSRService, Builder: CourseExtensionComplementaryActivitiesDataParamsBuilder, schema: courseExtensionComplementaryActivitiesDataDtoSchema, filterSchema: filterCourseExtensionComplementaryActivitiesDataDtoSchema },
  { resource: "courseInternshipData", CSService: CourseInternshipDataCSService, SSRService: CourseInternshipDataSSRService, Builder: CourseInternshipDataParamsBuilder, schema: courseInternshipDataDtoSchema, filterSchema: filterCourseInternshipDataDtoSchema },
  { resource: "courseRegistrationLockData", CSService: CourseRegistrationLockDataCSService, SSRService: CourseRegistrationLockDataSSRService, Builder: CourseRegistrationLockDataParamsBuilder, schema: courseRegistrationLockDataDtoSchema, filterSchema: filterCourseRegistrationLockDataDtoSchema },
  { resource: "courseSearchComplementaryActivitiesData", CSService: CourseSearchComplementaryActivitiesDataCSService, SSRService: CourseSearchComplementaryActivitiesDataSSRService, Builder: CourseSearchComplementaryActivitiesDataParamsBuilder, schema: courseSearchComplementaryActivitiesDataDtoSchema, filterSchema: filterCourseSearchComplementaryActivitiesDataDtoSchema },
  { resource: "courseStudentsData", CSService: CourseStudentsDataCSService, SSRService: CourseStudentsDataSSRService, Builder: CourseStudentsDataParamsBuilder, schema: courseStudentsDataDtoSchema, filterSchema: filterCourseStudentsDataDtoSchema },
  { resource: "courseTeacherWorkloadData", CSService: CourseTeacherWorkloadDataCSService, SSRService: CourseTeacherWorkloadDataSSRService, Builder: CourseTeacherWorkloadDataParamsBuilder, schema: courseTeacherWorkloadDataDtoSchema, filterSchema: filterCourseTeacherWorkloadDataDtoSchema },
  { resource: "courseTeachingComplementaryActivitiesData", CSService: CourseTeachingComplementaryActivitiesDataCSService, SSRService: CourseTeachingComplementaryActivitiesDataSSRService, Builder: CourseTeachingComplementaryActivitiesDataParamsBuilder, schema: courseTeachingComplementaryActivitiesDataDtoSchema, filterSchema: filterCourseTeachingComplementaryActivitiesDataDtoSchema },
]; 

export const TEACHER_DATA_RESOURCES: TeacherDataResource[] = [
  { resource: "teacherResearchAndExtensionProjectsData", CSService: TeacherResearchAndExtensionProjectsDataCSService, SSRService: TeacherResearchAndExtensionProjectsDataSSRService, Builder: TeacherResearchAndExtensionProjectsDataParamsBuilder, schema: registerTeacherResearchAndExtensionProjectsDataDtoSchema, hasGetAllForTeacher: true, registersWithCourse: false },
  { resource: "teacherSupervisedCompletionWorkData", CSService: TeacherSupervisedCompletionWorkDataCSService, SSRService: TeacherSupervisedCompletionWorkDataSSRService, Builder: TeacherSupervisedCompletionWorkDataParamsBuilder, schema: registerTeacherSupervisedCompletionWorkDataDtoSchema, hasGetAllForTeacher: false, registersWithCourse: true },
  { resource: "teacherTechnicalScientificProductionsData", CSService: TeacherTechnicalScientificProductionsDataCSService, SSRService: TeacherTechnicalScientificProductionsDataSSRService, Builder: TeacherTechnicalScientificProductionsDataParamsBuilder, schema: registerTeacherTechnicalScientificProductionsDataDtoSchema, hasGetAllForTeacher: true, registersWithCourse: false },
];
