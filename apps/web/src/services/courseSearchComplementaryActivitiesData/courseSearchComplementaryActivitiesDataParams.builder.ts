import {
  FilterCourseSearchComplementaryActivitiesDataDto,
  filterCourseSearchComplementaryActivitiesDataDtoSchema,
} from "@repo/shared/dtos/courseSearchComplementaryActivitiesData.dto";
import { BaseParamsBuilder } from "../params/baseParams.builder";
import { PaginationDto } from "@repo/shared/dtos/pagination.dto";

export type GetAllCourseSearchComplementaryActivitiesDataParams =
  FilterCourseSearchComplementaryActivitiesDataDto & PaginationDto;

export class CourseSearchComplementaryActivitiesDataParamsBuilder extends BaseParamsBuilder<FilterCourseSearchComplementaryActivitiesDataDto> {
  public applyFilters(
    filtersDto: FilterCourseSearchComplementaryActivitiesDataDto
  ): this {
    const validatedFilters =
      filterCourseSearchComplementaryActivitiesDataDtoSchema.safeParse(
        filtersDto
      );

    if (!validatedFilters.success) {
      return this;
    }

    if (validatedFilters.data?.year) {
      this.params["year"] = validatedFilters.data.year;
    }

    if (validatedFilters.data?.semester) {
      this.params["semester"] = validatedFilters.data.semester;
    }

    return this;
  }
}
