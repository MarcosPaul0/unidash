import { CourseStudentsListDataResponse } from "@repo/shared/responses/courseStudentsDataResponse.interface";

export interface CourseStudentsDataTableProps {
  courseStudentsData: CourseStudentsListDataResponse["courseStudentsData"];
}
