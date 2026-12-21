import { describe, expect, it } from "vitest";
import { StudentIncomingDataParamsBuilder } from "./studentIncomingData/studentIncomingDataParams.builder";
import { TeacherCourseParamsBuilder } from "./teacherCourse/teacherCourseParams.builder";

describe("student incoming data params", () => {
  it("WEB-08 keeps the valid year and semester filters plus the pagination", () => {
    const params = new StudentIncomingDataParamsBuilder()
      .applyPagination({ page: 2, itemsPerPage: 10 })
      .applyFilters({ year: "2023", semester: "second" })
      .build();

    expect(params).toEqual({ page: 2, itemsPerPage: 10, year: "2023", semester: "second" });
  });

  it("WEB-08 returns only the pagination when the filters fail the schema", () => {
    const params = new StudentIncomingDataParamsBuilder()
      .applyPagination({ page: 1 })
      .applyFilters({ year: "2023", semester: "third" } as never)
      .build();

    expect(params).toEqual({ page: 1 });
  });

  it("WEB-08 returns only the pagination without filters", () => {
    const params = new StudentIncomingDataParamsBuilder()
      .applyPagination({ page: 3 })
      .applyFilters(undefined)
      .build();

    expect(params).toEqual({ page: 3 });
  });
});

describe("teacher course params", () => {
  it("WEB-08 has no filters and returns only the pagination", () => {
    const params = new TeacherCourseParamsBuilder()
      .applyPagination({ page: 5, itemsPerPage: 20 })
      .applyFilters()
      .build();

    expect(params).toEqual({ page: 5, itemsPerPage: 20 });
  });
});
