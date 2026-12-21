import { CourseInternshipIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface InternshipsByRoleChartProps {
  internshipsByRole?: CourseInternshipIndicatorsResponse["internshipsByRole"];
}
