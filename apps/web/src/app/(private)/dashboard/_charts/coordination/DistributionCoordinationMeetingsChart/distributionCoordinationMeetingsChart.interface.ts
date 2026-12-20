import { CourseCoordinationIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface DistributionCoordinationMeetingsChartProps {
  meetings: CourseCoordinationIndicatorsResponse["meetings"];
  yearFrom: number | null;
  yearTo: number | null;
}
