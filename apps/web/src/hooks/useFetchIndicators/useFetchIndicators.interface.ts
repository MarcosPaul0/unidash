import { FilterIndicatorsDto } from "@repo/shared/dtos/indicators.dto";

export interface UseFetchIndicatorsParams<T> {
  fetchIndicators: (
    courseId: string,
    filters: FilterIndicatorsDto
  ) => Promise<T>;
}
