import { CourseWorkCompletionIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface WorkStatusChartProps {
  worksStatus?: CourseWorkCompletionIndicatorsResponse["worksStatus"];
}
