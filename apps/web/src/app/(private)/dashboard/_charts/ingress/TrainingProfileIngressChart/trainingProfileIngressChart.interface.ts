import { CourseStudentIncomingIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface TrainingProfileIngressChartProps {
  studentIncomingByCurrentEducation?: CourseStudentIncomingIndicatorsResponse["studentIncomingByCurrentEducation"];
}
