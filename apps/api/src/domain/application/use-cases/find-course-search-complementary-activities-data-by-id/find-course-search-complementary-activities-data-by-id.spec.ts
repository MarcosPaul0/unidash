import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseSearchComplementaryActivitiesDataRepository } from "test/repositories/in-memory-course-search-complementary-activities-data-repository";
import { makeCourseSearchComplementaryActivitiesData } from "test/factories/make-course-search-complementary-activities-data";
import { FindCourseSearchComplementaryActivitiesDataByIdUseCase } from "./find-course-search-complementary-activities-data-by-id";

let inCourseSearchComplementaryActivitiesDataRepository: InMemoryCourseSearchComplementaryActivitiesDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseSearchComplementaryActivitiesDataByIdUseCase;

describe("Find CourseSearchComplementaryActivitiesData By Id", () => {
  beforeEach(() => {
    inCourseSearchComplementaryActivitiesDataRepository = new InMemoryCourseSearchComplementaryActivitiesDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseSearchComplementaryActivitiesDataByIdUseCase(
      inCourseSearchComplementaryActivitiesDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course search complementary activities data to an admin", async () => {
    const courseSearchComplementaryActivitiesData = makeCourseSearchComplementaryActivitiesData({}, new UniqueEntityId("courseSearchComplementaryActivitiesData-1"));
    await inCourseSearchComplementaryActivitiesDataRepository.create(courseSearchComplementaryActivitiesData);

    const result = await sut.execute({
      courseSearchComplementaryActivitiesDataId: "courseSearchComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseSearchComplementaryActivitiesData });
  });

  it("COV-07 should return the course search complementary activities data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseSearchComplementaryActivitiesData = makeCourseSearchComplementaryActivitiesData({}, new UniqueEntityId("courseSearchComplementaryActivitiesData-1"));
    await inCourseSearchComplementaryActivitiesDataRepository.create(courseSearchComplementaryActivitiesData);

    const result = await sut.execute({
      courseSearchComplementaryActivitiesDataId: "courseSearchComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseSearchComplementaryActivitiesData });
  });

  it("COV-06 should return ResourceNotFoundError when the course search complementary activities data does not exist", async () => {
    const result = await sut.execute({
      courseSearchComplementaryActivitiesDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseSearchComplementaryActivitiesData = makeCourseSearchComplementaryActivitiesData({}, new UniqueEntityId("courseSearchComplementaryActivitiesData-1"));
    await inCourseSearchComplementaryActivitiesDataRepository.create(courseSearchComplementaryActivitiesData);

    const result = await sut.execute({
      courseSearchComplementaryActivitiesDataId: "courseSearchComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
