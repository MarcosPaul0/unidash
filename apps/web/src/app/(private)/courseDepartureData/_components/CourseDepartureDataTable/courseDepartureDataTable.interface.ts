import { CourseDepartureListDataResponse } from "@repo/shared/responses/courseDepartureDataResponse.interface";

export interface CourseDepartureDataTableProps {
  courseDepartureData: CourseDepartureListDataResponse["courseDepartureData"];
}
