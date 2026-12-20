import { CourseCoordinationListDataResponse } from "@repo/shared/responses/courseCoordinationDataResponse.interface";

export interface CourseCoordinationDataTableProps {
  courseCoordinationData: CourseCoordinationListDataResponse["courseCoordinationData"];
}
