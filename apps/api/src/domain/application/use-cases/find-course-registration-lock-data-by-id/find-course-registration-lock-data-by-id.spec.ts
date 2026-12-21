import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseRegistrationLockDataRepository } from "test/repositories/in-memory-course-registration-lock-data-repository";
import { makeCourseRegistrationLockData } from "test/factories/make-course-registration-lock-data";
import { FindCourseRegistrationLockDataByIdUseCase } from "./find-course-registration-lock-data-by-id";

let inCourseRegistrationLockDataRepository: InMemoryCourseRegistrationLockDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseRegistrationLockDataByIdUseCase;

describe("Find CourseRegistrationLockData By Id", () => {
  beforeEach(() => {
    inCourseRegistrationLockDataRepository = new InMemoryCourseRegistrationLockDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseRegistrationLockDataByIdUseCase(
      inCourseRegistrationLockDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course registration lock data to an admin", async () => {
    const courseRegistrationLockData = makeCourseRegistrationLockData({}, new UniqueEntityId("courseRegistrationLockData-1"));
    await inCourseRegistrationLockDataRepository.create(courseRegistrationLockData);

    const result = await sut.execute({
      courseRegistrationLockDataId: "courseRegistrationLockData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseRegistrationLockData });
  });

  it("COV-07 should return the course registration lock data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseRegistrationLockData = makeCourseRegistrationLockData({}, new UniqueEntityId("courseRegistrationLockData-1"));
    await inCourseRegistrationLockDataRepository.create(courseRegistrationLockData);

    const result = await sut.execute({
      courseRegistrationLockDataId: "courseRegistrationLockData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseRegistrationLockData });
  });

  it("COV-06 should return ResourceNotFoundError when the course registration lock data does not exist", async () => {
    const result = await sut.execute({
      courseRegistrationLockDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseRegistrationLockData = makeCourseRegistrationLockData({}, new UniqueEntityId("courseRegistrationLockData-1"));
    await inCourseRegistrationLockDataRepository.create(courseRegistrationLockData);

    const result = await sut.execute({
      courseRegistrationLockDataId: "courseRegistrationLockData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
