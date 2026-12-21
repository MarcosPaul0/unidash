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
import { UpdateCourseExtensionActivitiesDataUseCase } from "./update-course-extension-activities-data";

let inCourseExtensionActivitiesDataRepository: InMemoryCourseExtensionActivitiesDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: UpdateCourseExtensionActivitiesDataUseCase;

describe("Update CourseExtensionActivitiesData", () => {
  beforeEach(() => {
    inCourseExtensionActivitiesDataRepository = new InMemoryCourseExtensionActivitiesDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new UpdateCourseExtensionActivitiesDataUseCase(
      inCourseExtensionActivitiesDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should let an admin update the course extension activities data", async () => {
    const courseExtensionActivitiesData = makeCourseExtensionActivitiesData({ year: 2025 }, new UniqueEntityId("courseExtensionActivitiesData-1"));
    await inCourseExtensionActivitiesDataRepository.create(courseExtensionActivitiesData);

    const result = await sut.execute({
      courseExtensionActivitiesDataId: "courseExtensionActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseExtensionActivitiesData: inCourseExtensionActivitiesDataRepository.courseExtensionActivitiesData[0] });
    expect(inCourseExtensionActivitiesDataRepository.courseExtensionActivitiesData[0].year).toBe(2030);
  });

  it("COV-07 should let the course manager teacher update the course extension activities data", async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: "courseManagerTeacher",
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseExtensionActivitiesData = makeCourseExtensionActivitiesData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseExtensionActivitiesData-1")
    );
    await inCourseExtensionActivitiesDataRepository.create(courseExtensionActivitiesData);

    const result = await sut.execute({
      courseExtensionActivitiesDataId: "courseExtensionActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(inCourseExtensionActivitiesDataRepository.courseExtensionActivitiesData[0].year).toBe(2030);
  });

  it("COV-06 should return ResourceNotFoundError when the course extension activities data does not exist", async () => {
    const result = await sut.execute({
      courseExtensionActivitiesDataId: "non-existent-id",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should not update when the teacher is not the course manager", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseExtensionActivitiesData = makeCourseExtensionActivitiesData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseExtensionActivitiesData-1")
    );
    await inCourseExtensionActivitiesDataRepository.create(courseExtensionActivitiesData);

    const result = await sut.execute({
      courseExtensionActivitiesDataId: "courseExtensionActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseExtensionActivitiesDataRepository.courseExtensionActivitiesData[0].year).toBe(2025);
  });

  it("COV-08 should not update when the session user is a student", async () => {
    const courseExtensionActivitiesData = makeCourseExtensionActivitiesData({ year: 2025 }, new UniqueEntityId("courseExtensionActivitiesData-1"));
    await inCourseExtensionActivitiesDataRepository.create(courseExtensionActivitiesData);

    const result = await sut.execute({
      courseExtensionActivitiesDataId: "courseExtensionActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseExtensionActivitiesDataRepository.courseExtensionActivitiesData[0].year).toBe(2025);
  });
});
