import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseExtensionComplementaryActivitiesDataRepository } from "test/repositories/in-memory-course-extension-complementary-activities-data-repository";
import { makeCourseExtensionComplementaryActivitiesData } from "test/factories/make-course-extension-complementary-activities-data";
import { FindCourseExtensionComplementaryActivitiesDataByIdUseCase } from "./find-course-extension-complementary-activities-data-by-id";

let inCourseExtensionComplementaryActivitiesDataRepository: InMemoryCourseExtensionComplementaryActivitiesDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseExtensionComplementaryActivitiesDataByIdUseCase;

describe("Find CourseExtensionComplementaryActivitiesData By Id", () => {
  beforeEach(() => {
    inCourseExtensionComplementaryActivitiesDataRepository = new InMemoryCourseExtensionComplementaryActivitiesDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseExtensionComplementaryActivitiesDataByIdUseCase(
      inCourseExtensionComplementaryActivitiesDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course extension complementary activities data to an admin", async () => {
    const courseExtensionComplementaryActivitiesData = makeCourseExtensionComplementaryActivitiesData({}, new UniqueEntityId("courseExtensionComplementaryActivitiesData-1"));
    await inCourseExtensionComplementaryActivitiesDataRepository.create(courseExtensionComplementaryActivitiesData);

    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "courseExtensionComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseExtensionComplementaryActivitiesData });
  });

  it("COV-07 should return the course extension complementary activities data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseExtensionComplementaryActivitiesData = makeCourseExtensionComplementaryActivitiesData({}, new UniqueEntityId("courseExtensionComplementaryActivitiesData-1"));
    await inCourseExtensionComplementaryActivitiesDataRepository.create(courseExtensionComplementaryActivitiesData);

    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "courseExtensionComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseExtensionComplementaryActivitiesData });
  });

  it("COV-06 should return ResourceNotFoundError when the course extension complementary activities data does not exist", async () => {
    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseExtensionComplementaryActivitiesData = makeCourseExtensionComplementaryActivitiesData({}, new UniqueEntityId("courseExtensionComplementaryActivitiesData-1"));
    await inCourseExtensionComplementaryActivitiesDataRepository.create(courseExtensionComplementaryActivitiesData);

    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "courseExtensionComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
