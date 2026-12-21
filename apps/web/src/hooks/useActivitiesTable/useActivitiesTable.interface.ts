import { ActivitiesIndicators } from "@repo/shared/responses/indicators.response";

export interface UseActivitiesTableParams {
  data?: Record<string, ActivitiesIndicators>;
  labels: Record<string, string>;
}
