import { CourseInternshipIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface DistributionOfTimeSpentCompletingInternshipCardProps {
  internshipsByConclusionTime?: CourseInternshipIndicatorsResponse["internshipsByConclusionTime"];
}
