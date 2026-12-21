import { CourseIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface TeacherHoursDistributionChartProps {
  teachersWorkload?: CourseIndicatorsResponse["teachersWorkload"];
}
