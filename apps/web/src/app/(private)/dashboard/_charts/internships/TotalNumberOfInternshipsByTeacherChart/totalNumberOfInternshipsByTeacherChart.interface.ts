import { CourseInternshipIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface TotalNumberOfInternshipsByTeacherChartProps {
  internshipsByAdvisor?: CourseInternshipIndicatorsResponse["internshipsByAdvisor"];
}
