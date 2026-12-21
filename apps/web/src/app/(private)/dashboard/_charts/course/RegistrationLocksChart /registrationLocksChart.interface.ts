import { CourseIndicatorsResponse } from "@repo/shared/responses/indicators.response";

export interface RegistrationLocksChartProps {
  registrationLocks?: CourseIndicatorsResponse["registrationLocks"];
}
