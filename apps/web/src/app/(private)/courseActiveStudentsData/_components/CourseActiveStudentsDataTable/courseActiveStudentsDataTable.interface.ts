import { CourseActiveStudentsDataListResponse } from "@repo/shared/responses/courseActiveStudentsDataResponse.interface";

export interface CourseActiveStudentsDataTableProps {
  courseActiveStudentsData: CourseActiveStudentsDataListResponse["courseActiveStudentsData"];
}
