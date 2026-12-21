import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseExtensionActivitiesDataRepository } from "test/repositories/in-memory-course-extension-activities-data-repository";
import { makeCourseExtensionActivitiesData } from "test/factories/make-course-extension-activities-data copy";
import { FindCourseExtensionActivitiesDataByIdUseCase } from "./find-course-extension-activities-data-by-id";

let inCourseExtensionActivitiesDataRepository: InMemoryCourseExtensionActivitiesDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseExtensionActivitiesDataByIdUseCase;

describe("Find CourseExtensionActivitiesData By Id", () => {
  beforeEach(() => {
    inCourseExtensionActivitiesDataRepository = new InMemoryCourseExtensionActivitiesDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseExtensionActivitiesDataByIdUseCase(
      inCourseExtensionActivitiesDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course extension activities data to an admin", async () => {
    const courseExtensionActivitiesData = makeCourseExtensionActivitiesData({}, new UniqueEntityId("courseExtensionActivitiesData-1"));
    await inCourseExtensionActivitiesDataRepository.create(courseExtensionActivitiesData);

    const result = await sut.execute({
      courseExtensionActivitiesDataId: "courseExtensionActivitiesData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseExtensionActivitiesData });
  });

  it("COV-07 should return the course extension activities data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseExtensionActivitiesData = makeCourseExtensionActivitiesData({}, new UniqueEntityId("courseExtensionActivitiesData-1"));
    await inCourseExtensionActivitiesDataRepository.create(courseExtensionActivitiesData);

    const result = await sut.execute({
      courseExtensionActivitiesDataId: "courseExtensionActivitiesData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseExtensionActivitiesData });
  });

  it("COV-06 should return ResourceNotFoundError when the course extension activities data does not exist", async () => {
    const result = await sut.execute({
      courseExtensionActivitiesDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseExtensionActivitiesData = makeCourseExtensionActivitiesData({}, new UniqueEntityId("courseExtensionActivitiesData-1"));
    await inCourseExtensionActivitiesDataRepository.create(courseExtensionActivitiesData);

    const result = await sut.execute({
      courseExtensionActivitiesDataId: "courseExtensionActivitiesData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
