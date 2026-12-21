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
import { UpdateCourseCompletionWorkDataUseCase } from "./update-course-completion-work-data";

let inCourseCompletionWorkDataRepository: InMemoryCourseCompletionWorkDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: UpdateCourseCompletionWorkDataUseCase;

describe("Update CourseCompletionWorkData", () => {
  beforeEach(() => {
    inCourseCompletionWorkDataRepository = new InMemoryCourseCompletionWorkDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new UpdateCourseCompletionWorkDataUseCase(
      inCourseCompletionWorkDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should let an admin update the course completion work data", async () => {
    const courseCompletionWorkData = makeCourseCompletionWorkData({ year: 2025 }, new UniqueEntityId("courseCompletionWorkData-1"));
    await inCourseCompletionWorkDataRepository.create(courseCompletionWorkData);

    const result = await sut.execute({
      courseCompletionWorkDataId: "courseCompletionWorkData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseCompletionWorkData: inCourseCompletionWorkDataRepository.courseCompletionWorkData[0] });
    expect(inCourseCompletionWorkDataRepository.courseCompletionWorkData[0].year).toBe(2030);
  });

  it("COV-07 should let the course manager teacher update the course completion work data", async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: "courseManagerTeacher",
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseCompletionWorkData = makeCourseCompletionWorkData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseCompletionWorkData-1")
    );
    await inCourseCompletionWorkDataRepository.create(courseCompletionWorkData);

    const result = await sut.execute({
      courseCompletionWorkDataId: "courseCompletionWorkData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(inCourseCompletionWorkDataRepository.courseCompletionWorkData[0].year).toBe(2030);
  });

  it("COV-06 should return ResourceNotFoundError when the course completion work data does not exist", async () => {
    const result = await sut.execute({
      courseCompletionWorkDataId: "non-existent-id",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should not update when the teacher is not the course manager", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseCompletionWorkData = makeCourseCompletionWorkData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseCompletionWorkData-1")
    );
    await inCourseCompletionWorkDataRepository.create(courseCompletionWorkData);

    const result = await sut.execute({
      courseCompletionWorkDataId: "courseCompletionWorkData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseCompletionWorkDataRepository.courseCompletionWorkData[0].year).toBe(2025);
  });

  it("COV-08 should not update when the session user is a student", async () => {
    const courseCompletionWorkData = makeCourseCompletionWorkData({ year: 2025 }, new UniqueEntityId("courseCompletionWorkData-1"));
    await inCourseCompletionWorkDataRepository.create(courseCompletionWorkData);

    const result = await sut.execute({
      courseCompletionWorkDataId: "courseCompletionWorkData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseCompletionWorkDataRepository.courseCompletionWorkData[0].year).toBe(2025);
  });
});
