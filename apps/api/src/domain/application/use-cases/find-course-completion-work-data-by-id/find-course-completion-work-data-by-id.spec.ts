import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseCompletionWorkDataRepository } from "test/repositories/in-memory-course-completion-work-data-repository";
import { makeCourseCompletionWorkData } from "test/factories/make-course-completion-work-data";
import { FindCourseCompletionWorkDataByIdUseCase } from "./find-course-completion-work-data-by-id";

let inCourseCompletionWorkDataRepository: InMemoryCourseCompletionWorkDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseCompletionWorkDataByIdUseCase;

describe("Find CourseCompletionWorkData By Id", () => {
  beforeEach(() => {
    inCourseCompletionWorkDataRepository = new InMemoryCourseCompletionWorkDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseCompletionWorkDataByIdUseCase(
      inCourseCompletionWorkDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course completion work data to an admin", async () => {
    const courseCompletionWorkData = makeCourseCompletionWorkData({}, new UniqueEntityId("courseCompletionWorkData-1"));
    await inCourseCompletionWorkDataRepository.create(courseCompletionWorkData);

    const result = await sut.execute({
      courseCompletionWorkDataId: "courseCompletionWorkData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseCompletionWorkData });
  });

  it("COV-07 should return the course completion work data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseCompletionWorkData = makeCourseCompletionWorkData({}, new UniqueEntityId("courseCompletionWorkData-1"));
    await inCourseCompletionWorkDataRepository.create(courseCompletionWorkData);

    const result = await sut.execute({
      courseCompletionWorkDataId: "courseCompletionWorkData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseCompletionWorkData });
  });

  it("COV-06 should return ResourceNotFoundError when the course completion work data does not exist", async () => {
    const result = await sut.execute({
      courseCompletionWorkDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseCompletionWorkData = makeCourseCompletionWorkData({}, new UniqueEntityId("courseCompletionWorkData-1"));
    await inCourseCompletionWorkDataRepository.create(courseCompletionWorkData);

    const result = await sut.execute({
      courseCompletionWorkDataId: "courseCompletionWorkData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
