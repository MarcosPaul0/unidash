import {
  FilterCourseStudentsDataDto,
  filterCourseStudentsDataDtoSchema,
} from "@repo/shared/dtos/courseStudentsData.dto";
import { BaseParamsBuilder } from "../params/baseParams.builder";
import { PaginationDto } from "@repo/shared/dtos/pagination.dto";

export type GetAllCourseStudentsDataParams = FilterCourseStudentsDataDto &
  PaginationDto;

export class CourseStudentsDataParamsBuilder extends BaseParamsBuilder<FilterCourseStudentsDataDto> {
  public applyFilters(filtersDto: FilterCourseStudentsDataDto): this {
    const validatedFilters =
      filterCourseStudentsDataDtoSchema.safeParse(filtersDto);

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
