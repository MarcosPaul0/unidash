/* Tabela dos componentes dos recursos course*Data para app/(private)/courseDataComponents.spec.tsx. */
import type { ComponentType } from "react";
import type { ZodObject, ZodRawShape } from "zod";
import { RegisterCourseActiveStudentsDataForm } from "@unidash/app/(private)/courseActiveStudentsData/_components/RegisterCourseActiveStudentsDataForm";
import { EditCourseActiveStudentsDataForm } from "@unidash/app/(private)/courseActiveStudentsData/_components/EditCourseActiveStudentsDataForm";
import { DeleteCourseActiveStudentsDataDialog } from "@unidash/app/(private)/courseActiveStudentsData/_components/DeleteCourseActiveStudentsDataDialog";
import { CourseActiveStudentsDataTable } from "@unidash/app/(private)/courseActiveStudentsData/_components/CourseActiveStudentsDataTable";
import { CourseActiveStudentsDataActions } from "@unidash/app/(private)/courseActiveStudentsData/_components/CourseActiveStudentsDataActions";
import { CourseActiveStudentsDataCSService } from "@unidash/services/courseActiveStudentsData/courseActiveStudentsData.cs.service";
import { courseActiveStudentsDataDtoSchema } from "@repo/shared/dtos/courseActiveStudentsData.dto";
import { CourseCompletionWorkDataForm } from "@unidash/app/(private)/courseCompletionWorkData/_components/CourseCompletionWorkDataForm";
import { EditCourseCompletionWorkDataForm } from "@unidash/app/(private)/courseCompletionWorkData/_components/EditCourseCompletionWorkDataForm";
import { DeleteCourseCompletionWorkDataDialog } from "@unidash/app/(private)/courseCompletionWorkData/_components/DeleteCourseCompletionWorkDataDialog";
import { CourseCompletionWorkDataTable } from "@unidash/app/(private)/courseCompletionWorkData/_components/CourseCompletionWorkDataTable";
import { CourseCompletionWorkDataActions } from "@unidash/app/(private)/courseCompletionWorkData/_components/CourseCompletionWorkDataActions";
import { CourseCompletionWorkDataCSService } from "@unidash/services/courseCompletionWorkData/courseCompletionWorkData.cs.service";
import { courseCompletionWorkDataDtoSchema } from "@repo/shared/dtos/courseCompletionWorkData.dto";
import { CourseCoordinationDataForm } from "@unidash/app/(private)/courseCoordinationData/_components/CourseCoordinationDataForm";
import { EditCourseCoordinationDataForm } from "@unidash/app/(private)/courseCoordinationData/_components/EditCourseCoordinationDataForm";
import { DeleteCourseCoordinationDataDialog } from "@unidash/app/(private)/courseCoordinationData/_components/DeleteCourseCoordinationDataDialog";
import { CourseCoordinationDataTable } from "@unidash/app/(private)/courseCoordinationData/_components/CourseCoordinationDataTable";
import { CourseCoordinationDataActions } from "@unidash/app/(private)/courseCoordinationData/_components/CourseCoordinationDataActions";
import { CourseCoordinationDataCSService } from "@unidash/services/courseCoordinationData/courseCoordinationData.cs.service";
import { courseCoordinationDataDtoSchema } from "@repo/shared/dtos/courseCoordinationData.dto";
import { CourseDepartureDataForm } from "@unidash/app/(private)/courseDepartureData/_components/CourseDepartureDataForm";
import { EditCourseDepartureDataForm } from "@unidash/app/(private)/courseDepartureData/_components/EditCourseDepartureDataForm";
import { DeleteCourseDepartureDataDialog } from "@unidash/app/(private)/courseDepartureData/_components/DeleteCourseDepartureDataDialog";
import { CourseDepartureDataTable } from "@unidash/app/(private)/courseDepartureData/_components/CourseDepartureDataTable";
import { CourseDepartureDataActions } from "@unidash/app/(private)/courseDepartureData/_components/CourseDepartureDataActions";
import { CourseDepartureDataCSService } from "@unidash/services/courseDepartureData/courseDepartureData.cs.service";
import { courseDepartureDataDtoSchema } from "@repo/shared/dtos/courseDepartureData.dto";
import { CourseExtensionActivitiesDataForm } from "@unidash/app/(private)/courseExtensionActivitiesData/_components/CourseExtensionActivitiesDataForm";
import { EditCourseExtensionActivitiesDataForm } from "@unidash/app/(private)/courseExtensionActivitiesData/_components/EditCourseExtensionActivitiesDataForm";
import { DeleteCourseExtensionActivitiesDataDialog } from "@unidash/app/(private)/courseExtensionActivitiesData/_components/DeleteCourseExtensionActivitiesDataDialog";
import { CourseExtensionActivitiesDataTable } from "@unidash/app/(private)/courseExtensionActivitiesData/_components/CourseExtensionActivitiesDataTable";
import { CourseExtensionActivitiesDataActions } from "@unidash/app/(private)/courseExtensionActivitiesData/_components/CourseExtensionActivitiesDataActions";
import { CourseExtensionActivitiesDataCSService } from "@unidash/services/courseExtensionActivitiesData/courseExtensionActivitiesData.cs.service";
import { courseExtensionActivitiesDataDtoSchema } from "@repo/shared/dtos/courseExtensionActivitiesData.dto";
import { CourseExtensionComplementaryActivitiesDataForm } from "@unidash/app/(private)/courseExtensionComplementaryActivitiesData/_components/CourseExtensionComplementaryActivitiesDataForm";
import { EditCourseExtensionComplementaryActivitiesDataForm } from "@unidash/app/(private)/courseExtensionComplementaryActivitiesData/_components/EditCourseExtensionComplementaryActivitiesDataForm";
import { DeleteCourseExtensionComplementaryActivitiesDataDialog } from "@unidash/app/(private)/courseExtensionComplementaryActivitiesData/_components/DeleteCourseExtensionComplementaryActivitiesDataDialog";
import { CourseExtensionComplementaryActivitiesDataTable } from "@unidash/app/(private)/courseExtensionComplementaryActivitiesData/_components/CourseExtensionComplementaryActivitiesDataTable";
import { CourseExtensionComplementaryActivitiesDataActions } from "@unidash/app/(private)/courseExtensionComplementaryActivitiesData/_components/CourseExtensionComplementaryActivitiesDataActions";
import { CourseExtensionComplementaryActivitiesDataCSService } from "@unidash/services/courseExtensionComplementaryActivitiesData/courseExtensionComplementaryActivitiesData.cs.service";
import { courseExtensionComplementaryActivitiesDataDtoSchema } from "@repo/shared/dtos/courseExtensionComplementaryActivitiesData.dto";
import { CourseInternshipDataForm } from "@unidash/app/(private)/courseInternshipData/_components/CourseInternshipDataForm";
import { EditCourseInternshipDataForm } from "@unidash/app/(private)/courseInternshipData/_components/EditCourseInternshipDataForm";
import { DeleteCourseInternshipDataDialog } from "@unidash/app/(private)/courseInternshipData/_components/DeleteCourseInternshipDataDialog";
import { CourseInternshipDataTable } from "@unidash/app/(private)/courseInternshipData/_components/CourseInternshipDataTable";
import { CourseInternshipDataActions } from "@unidash/app/(private)/courseInternshipData/_components/CourseInternshipDataActions";
import { CourseInternshipDataCSService } from "@unidash/services/courseInternshipData/courseInternshipData.cs.service";
import { courseInternshipDataDtoSchema } from "@repo/shared/dtos/courseInternshipData.dto";
import { CourseRegistrationLockDataForm } from "@unidash/app/(private)/courseRegistrationLockData/_components/CourseRegistrationLockDataForm";
import { EditCourseRegistrationLockDataForm } from "@unidash/app/(private)/courseRegistrationLockData/_components/EditCourseRegistrationLockDataForm";
import { DeleteCourseRegistrationLockDataDialog } from "@unidash/app/(private)/courseRegistrationLockData/_components/DeleteCourseRegistrationLockDataDialog";
import { CourseRegistrationLockDataTable } from "@unidash/app/(private)/courseRegistrationLockData/_components/CourseRegistrationLockDataTable";
import { CourseRegistrationLockDataActions } from "@unidash/app/(private)/courseRegistrationLockData/_components/CourseRegistrationLockDataActions";
import { CourseRegistrationLockDataCSService } from "@unidash/services/courseRegistrationLockData/courseRegistrationLockData.cs.service";
import { courseRegistrationLockDataDtoSchema } from "@repo/shared/dtos/courseRegistrationLockData.dto";
import { CourseSearchComplementaryActivitiesDataForm } from "@unidash/app/(private)/courseSearchComplementaryActivitiesData/_components/CourseSearchComplementaryActivitiesDataForm";
import { EditCourseSearchComplementaryActivitiesDataForm } from "@unidash/app/(private)/courseSearchComplementaryActivitiesData/_components/EditCourseSearchComplementaryActivitiesDataForm";
import { DeleteCourseSearchComplementaryActivitiesDataDialog } from "@unidash/app/(private)/courseSearchComplementaryActivitiesData/_components/DeleteCourseSearchComplementaryActivitiesDataDialog";
import { CourseSearchComplementaryActivitiesDataTable } from "@unidash/app/(private)/courseSearchComplementaryActivitiesData/_components/CourseSearchComplementaryActivitiesDataTable";
import { CourseSearchComplementaryActivitiesDataActions } from "@unidash/app/(private)/courseSearchComplementaryActivitiesData/_components/CourseSearchComplementaryActivitiesDataActions";
import { CourseSearchComplementaryActivitiesDataCSService } from "@unidash/services/courseSearchComplementaryActivitiesData/courseSearchComplementaryActivitiesData.cs.service";
import { courseSearchComplementaryActivitiesDataDtoSchema } from "@repo/shared/dtos/courseSearchComplementaryActivitiesData.dto";
import { CourseStudentsDataForm } from "@unidash/app/(private)/courseStudentsData/_components/CourseStudentsDataForm";
import { EditCourseStudentsDataForm } from "@unidash/app/(private)/courseStudentsData/_components/EditCourseStudentsDataForm";
import { DeleteCourseStudentsDataDialog } from "@unidash/app/(private)/courseStudentsData/_components/DeleteCourseStudentsDataDialog";
import { CourseStudentsDataTable } from "@unidash/app/(private)/courseStudentsData/_components/CourseStudentsDataTable";
import { CourseStudentsDataActions } from "@unidash/app/(private)/courseStudentsData/_components/CourseStudentsDataActions";
import { CourseStudentsDataCSService } from "@unidash/services/courseStudentsData/courseStudentsData.cs.service";
import { courseStudentsDataDtoSchema } from "@repo/shared/dtos/courseStudentsData.dto";
import { CourseTeacherWorkloadDataForm } from "@unidash/app/(private)/courseTeacherWorkloadData/_components/CourseTeacherWorkloadDataForm";
import { EditCourseTeacherWorkloadDataForm } from "@unidash/app/(private)/courseTeacherWorkloadData/_components/EditCourseTeacherWorkloadDataForm";
import { DeleteCourseTeacherWorkloadDataDialog } from "@unidash/app/(private)/courseTeacherWorkloadData/_components/DeleteCourseTeacherWorkloadDataDialog";
import { CourseTeacherWorkloadDataTable } from "@unidash/app/(private)/courseTeacherWorkloadData/_components/CourseTeacherWorkloadDataTable";
import { CourseTeacherWorkloadDataActions } from "@unidash/app/(private)/courseTeacherWorkloadData/_components/CourseTeacherWorkloadDataActions";
import { CourseTeacherWorkloadDataCSService } from "@unidash/services/courseTeacherWorkloadData/courseTeacherWorkloadData.cs.service";
import { courseTeacherWorkloadDataDtoSchema } from "@repo/shared/dtos/courseTeacherWorkloadData.dto";
import { CourseTeachingComplementaryActivitiesDataForm } from "@unidash/app/(private)/courseTeachingComplementaryActivitiesData/_components/CourseTeachingComplementaryActivitiesDataForm";
import { EditCourseTeachingComplementaryActivitiesDataForm } from "@unidash/app/(private)/courseTeachingComplementaryActivitiesData/_components/EditCourseTeachingComplementaryActivitiesDataForm";
import { DeleteCourseTeachingComplementaryActivitiesDataDialog } from "@unidash/app/(private)/courseTeachingComplementaryActivitiesData/_components/DeleteCourseTeachingComplementaryActivitiesDataDialog";
import { CourseTeachingComplementaryActivitiesDataTable } from "@unidash/app/(private)/courseTeachingComplementaryActivitiesData/_components/CourseTeachingComplementaryActivitiesDataTable";
import { CourseTeachingComplementaryActivitiesDataActions } from "@unidash/app/(private)/courseTeachingComplementaryActivitiesData/_components/CourseTeachingComplementaryActivitiesDataActions";
import { CourseTeachingComplementaryActivitiesDataCSService } from "@unidash/services/courseTeachingComplementaryActivitiesData/courseTeachingComplementaryActivitiesData.cs.service";
import { courseTeachingComplementaryActivitiesDataDtoSchema } from "@repo/shared/dtos/courseTeachingComplementaryActivitiesData.dto";

/** Cada recurso nomeia suas props; a tabela as passa pelo nome do recurso. */
type AnyComponent = ComponentType<Record<string, unknown>>;
const asAny = (component: unknown) => component as AnyComponent;

export interface CourseDataComponents {
  resource: string;
  /** Formulários com campos só numéricos/texto, cobertos pelo teste genérico. */
  genericForms: boolean;
  hasEditLink: boolean;
  RegisterForm: AnyComponent;
  EditForm: AnyComponent;
  DeleteDialog: AnyComponent;
  Table: AnyComponent;
  Actions: AnyComponent;
  service: { register: unknown; update: unknown; delete: unknown };
  schema: ZodObject<ZodRawShape>;
}

export const COURSE_DATA_COMPONENTS: CourseDataComponents[] = [
  { resource: "courseActiveStudentsData", genericForms: false, hasEditLink: true, RegisterForm: asAny(RegisterCourseActiveStudentsDataForm), EditForm: asAny(EditCourseActiveStudentsDataForm), DeleteDialog: asAny(DeleteCourseActiveStudentsDataDialog), Table: asAny(CourseActiveStudentsDataTable), Actions: asAny(CourseActiveStudentsDataActions), service: CourseActiveStudentsDataCSService, schema: courseActiveStudentsDataDtoSchema },
  { resource: "courseCompletionWorkData", genericForms: true, hasEditLink: false, RegisterForm: asAny(CourseCompletionWorkDataForm), EditForm: asAny(EditCourseCompletionWorkDataForm), DeleteDialog: asAny(DeleteCourseCompletionWorkDataDialog), Table: asAny(CourseCompletionWorkDataTable), Actions: asAny(CourseCompletionWorkDataActions), service: CourseCompletionWorkDataCSService, schema: courseCompletionWorkDataDtoSchema },
  { resource: "courseCoordinationData", genericForms: true, hasEditLink: true, RegisterForm: asAny(CourseCoordinationDataForm), EditForm: asAny(EditCourseCoordinationDataForm), DeleteDialog: asAny(DeleteCourseCoordinationDataDialog), Table: asAny(CourseCoordinationDataTable), Actions: asAny(CourseCoordinationDataActions), service: CourseCoordinationDataCSService, schema: courseCoordinationDataDtoSchema },
  { resource: "courseDepartureData", genericForms: true, hasEditLink: true, RegisterForm: asAny(CourseDepartureDataForm), EditForm: asAny(EditCourseDepartureDataForm), DeleteDialog: asAny(DeleteCourseDepartureDataDialog), Table: asAny(CourseDepartureDataTable), Actions: asAny(CourseDepartureDataActions), service: CourseDepartureDataCSService, schema: courseDepartureDataDtoSchema },
  { resource: "courseExtensionActivitiesData", genericForms: true, hasEditLink: true, RegisterForm: asAny(CourseExtensionActivitiesDataForm), EditForm: asAny(EditCourseExtensionActivitiesDataForm), DeleteDialog: asAny(DeleteCourseExtensionActivitiesDataDialog), Table: asAny(CourseExtensionActivitiesDataTable), Actions: asAny(CourseExtensionActivitiesDataActions), service: CourseExtensionActivitiesDataCSService, schema: courseExtensionActivitiesDataDtoSchema },
  { resource: "courseExtensionComplementaryActivitiesData", genericForms: true, hasEditLink: true, RegisterForm: asAny(CourseExtensionComplementaryActivitiesDataForm), EditForm: asAny(EditCourseExtensionComplementaryActivitiesDataForm), DeleteDialog: asAny(DeleteCourseExtensionComplementaryActivitiesDataDialog), Table: asAny(CourseExtensionComplementaryActivitiesDataTable), Actions: asAny(CourseExtensionComplementaryActivitiesDataActions), service: CourseExtensionComplementaryActivitiesDataCSService, schema: courseExtensionComplementaryActivitiesDataDtoSchema },
  { resource: "courseInternshipData", genericForms: false, hasEditLink: false, RegisterForm: asAny(CourseInternshipDataForm), EditForm: asAny(EditCourseInternshipDataForm), DeleteDialog: asAny(DeleteCourseInternshipDataDialog), Table: asAny(CourseInternshipDataTable), Actions: asAny(CourseInternshipDataActions), service: CourseInternshipDataCSService, schema: courseInternshipDataDtoSchema },
  { resource: "courseRegistrationLockData", genericForms: true, hasEditLink: true, RegisterForm: asAny(CourseRegistrationLockDataForm), EditForm: asAny(EditCourseRegistrationLockDataForm), DeleteDialog: asAny(DeleteCourseRegistrationLockDataDialog), Table: asAny(CourseRegistrationLockDataTable), Actions: asAny(CourseRegistrationLockDataActions), service: CourseRegistrationLockDataCSService, schema: courseRegistrationLockDataDtoSchema },
  { resource: "courseSearchComplementaryActivitiesData", genericForms: true, hasEditLink: true, RegisterForm: asAny(CourseSearchComplementaryActivitiesDataForm), EditForm: asAny(EditCourseSearchComplementaryActivitiesDataForm), DeleteDialog: asAny(DeleteCourseSearchComplementaryActivitiesDataDialog), Table: asAny(CourseSearchComplementaryActivitiesDataTable), Actions: asAny(CourseSearchComplementaryActivitiesDataActions), service: CourseSearchComplementaryActivitiesDataCSService, schema: courseSearchComplementaryActivitiesDataDtoSchema },
  { resource: "courseStudentsData", genericForms: true, hasEditLink: true, RegisterForm: asAny(CourseStudentsDataForm), EditForm: asAny(EditCourseStudentsDataForm), DeleteDialog: asAny(DeleteCourseStudentsDataDialog), Table: asAny(CourseStudentsDataTable), Actions: asAny(CourseStudentsDataActions), service: CourseStudentsDataCSService, schema: courseStudentsDataDtoSchema },
  { resource: "courseTeacherWorkloadData", genericForms: false, hasEditLink: true, RegisterForm: asAny(CourseTeacherWorkloadDataForm), EditForm: asAny(EditCourseTeacherWorkloadDataForm), DeleteDialog: asAny(DeleteCourseTeacherWorkloadDataDialog), Table: asAny(CourseTeacherWorkloadDataTable), Actions: asAny(CourseTeacherWorkloadDataActions), service: CourseTeacherWorkloadDataCSService, schema: courseTeacherWorkloadDataDtoSchema },
  { resource: "courseTeachingComplementaryActivitiesData", genericForms: true, hasEditLink: true, RegisterForm: asAny(CourseTeachingComplementaryActivitiesDataForm), EditForm: asAny(EditCourseTeachingComplementaryActivitiesDataForm), DeleteDialog: asAny(DeleteCourseTeachingComplementaryActivitiesDataDialog), Table: asAny(CourseTeachingComplementaryActivitiesDataTable), Actions: asAny(CourseTeachingComplementaryActivitiesDataActions), service: CourseTeachingComplementaryActivitiesDataCSService, schema: courseTeachingComplementaryActivitiesDataDtoSchema },
];
