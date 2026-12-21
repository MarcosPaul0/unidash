import { CourseInternshipIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface CitiesWithTheHighestInternshipsChartProps {
  internshipsByCity?: CourseInternshipIndicatorsResponse["internshipsByCity"];
}
