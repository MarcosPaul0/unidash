import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseCoordinationDataRepository } from "test/repositories/in-memory-course-coordination-data-repository";
import { makeCourseCoordinationData } from "test/factories/make-course-coordination-data";
import { FindCourseCoordinationDataByIdUseCase } from "./find-course-coordination-data-by-id";

let inCourseCoordinationDataRepository: InMemoryCourseCoordinationDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseCoordinationDataByIdUseCase;

describe("Find CourseCoordinationData By Id", () => {
  beforeEach(() => {
    inCourseCoordinationDataRepository = new InMemoryCourseCoordinationDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseCoordinationDataByIdUseCase(
      inCourseCoordinationDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course coordination data to an admin", async () => {
    const courseCoordinationData = makeCourseCoordinationData({}, new UniqueEntityId("courseCoordinationData-1"));
    await inCourseCoordinationDataRepository.create(courseCoordinationData);

    const result = await sut.execute({
      courseCoordinationDataId: "courseCoordinationData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseCoordinationData });
  });

  it("COV-07 should return the course coordination data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseCoordinationData = makeCourseCoordinationData({}, new UniqueEntityId("courseCoordinationData-1"));
    await inCourseCoordinationDataRepository.create(courseCoordinationData);

    const result = await sut.execute({
      courseCoordinationDataId: "courseCoordinationData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseCoordinationData });
  });

  it("COV-06 should return ResourceNotFoundError when the course coordination data does not exist", async () => {
    const result = await sut.execute({
      courseCoordinationDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseCoordinationData = makeCourseCoordinationData({}, new UniqueEntityId("courseCoordinationData-1"));
    await inCourseCoordinationDataRepository.create(courseCoordinationData);

    const result = await sut.execute({
      courseCoordinationDataId: "courseCoordinationData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
