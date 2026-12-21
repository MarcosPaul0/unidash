import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseActiveStudentsDataRepository } from "test/repositories/in-memory-course-active-students-data-repository";
import { makeCourseActiveStudentsData } from "test/factories/make-course-active-students-data";
import { UpdateCourseActiveStudentsDataUseCase } from "./update-course-active-students-data";

let inCourseActiveStudentsDataRepository: InMemoryCourseActiveStudentsDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: UpdateCourseActiveStudentsDataUseCase;

describe("Update CourseActiveStudentsData", () => {
  beforeEach(() => {
    inCourseActiveStudentsDataRepository = new InMemoryCourseActiveStudentsDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new UpdateCourseActiveStudentsDataUseCase(
      inCourseActiveStudentsDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should let an admin update the course active students data", async () => {
    const courseActiveStudentsData = makeCourseActiveStudentsData({ year: 2025 }, new UniqueEntityId("courseActiveStudentsData-1"));
    await inCourseActiveStudentsDataRepository.create(courseActiveStudentsData);

    const result = await sut.execute({
      courseActiveStudentsDataId: "courseActiveStudentsData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseActiveStudentsData: inCourseActiveStudentsDataRepository.courseActiveStudentsData[0] });
    expect(inCourseActiveStudentsDataRepository.courseActiveStudentsData[0].year).toBe(2030);
  });

  it("COV-07 should let the course manager teacher update the course active students data", async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: "courseManagerTeacher",
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseActiveStudentsData = makeCourseActiveStudentsData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseActiveStudentsData-1")
    );
    await inCourseActiveStudentsDataRepository.create(courseActiveStudentsData);

    const result = await sut.execute({
      courseActiveStudentsDataId: "courseActiveStudentsData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(inCourseActiveStudentsDataRepository.courseActiveStudentsData[0].year).toBe(2030);
  });

  it("COV-06 should return ResourceNotFoundError when the course active students data does not exist", async () => {
    const result = await sut.execute({
      courseActiveStudentsDataId: "non-existent-id",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should not update when the teacher is not the course manager", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseActiveStudentsData = makeCourseActiveStudentsData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseActiveStudentsData-1")
    );
    await inCourseActiveStudentsDataRepository.create(courseActiveStudentsData);

    const result = await sut.execute({
      courseActiveStudentsDataId: "courseActiveStudentsData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseActiveStudentsDataRepository.courseActiveStudentsData[0].year).toBe(2025);
  });

  it("COV-08 should not update when the session user is a student", async () => {
    const courseActiveStudentsData = makeCourseActiveStudentsData({ year: 2025 }, new UniqueEntityId("courseActiveStudentsData-1"));
    await inCourseActiveStudentsDataRepository.create(courseActiveStudentsData);

    const result = await sut.execute({
      courseActiveStudentsDataId: "courseActiveStudentsData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseActiveStudentsDataRepository.courseActiveStudentsData[0].year).toBe(2025);
  });
});
