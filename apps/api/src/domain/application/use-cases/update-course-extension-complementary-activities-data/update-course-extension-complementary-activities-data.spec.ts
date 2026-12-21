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
import { UpdateCourseExtensionComplementaryActivitiesDataUseCase } from "./update-course-extension-complementary-activities-data";

let inCourseExtensionComplementaryActivitiesDataRepository: InMemoryCourseExtensionComplementaryActivitiesDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: UpdateCourseExtensionComplementaryActivitiesDataUseCase;

describe("Update CourseExtensionComplementaryActivitiesData", () => {
  beforeEach(() => {
    inCourseExtensionComplementaryActivitiesDataRepository = new InMemoryCourseExtensionComplementaryActivitiesDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new UpdateCourseExtensionComplementaryActivitiesDataUseCase(
      inCourseExtensionComplementaryActivitiesDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should let an admin update the course extension complementary activities data", async () => {
    const courseExtensionComplementaryActivitiesData = makeCourseExtensionComplementaryActivitiesData({ year: 2025 }, new UniqueEntityId("courseExtensionComplementaryActivitiesData-1"));
    await inCourseExtensionComplementaryActivitiesDataRepository.create(courseExtensionComplementaryActivitiesData);

    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "courseExtensionComplementaryActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseExtensionComplementaryActivitiesData: inCourseExtensionComplementaryActivitiesDataRepository.courseExtensionComplementaryActivitiesData[0] });
    expect(inCourseExtensionComplementaryActivitiesDataRepository.courseExtensionComplementaryActivitiesData[0].year).toBe(2030);
  });

  it("COV-07 should let the course manager teacher update the course extension complementary activities data", async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: "courseManagerTeacher",
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseExtensionComplementaryActivitiesData = makeCourseExtensionComplementaryActivitiesData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseExtensionComplementaryActivitiesData-1")
    );
    await inCourseExtensionComplementaryActivitiesDataRepository.create(courseExtensionComplementaryActivitiesData);

    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "courseExtensionComplementaryActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(inCourseExtensionComplementaryActivitiesDataRepository.courseExtensionComplementaryActivitiesData[0].year).toBe(2030);
  });

  it("COV-06 should return ResourceNotFoundError when the course extension complementary activities data does not exist", async () => {
    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "non-existent-id",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should not update when the teacher is not the course manager", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseExtensionComplementaryActivitiesData = makeCourseExtensionComplementaryActivitiesData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseExtensionComplementaryActivitiesData-1")
    );
    await inCourseExtensionComplementaryActivitiesDataRepository.create(courseExtensionComplementaryActivitiesData);

    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "courseExtensionComplementaryActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseExtensionComplementaryActivitiesDataRepository.courseExtensionComplementaryActivitiesData[0].year).toBe(2025);
  });

  it("COV-08 should not update when the session user is a student", async () => {
    const courseExtensionComplementaryActivitiesData = makeCourseExtensionComplementaryActivitiesData({ year: 2025 }, new UniqueEntityId("courseExtensionComplementaryActivitiesData-1"));
    await inCourseExtensionComplementaryActivitiesDataRepository.create(courseExtensionComplementaryActivitiesData);

    const result = await sut.execute({
      courseExtensionComplementaryActivitiesDataId: "courseExtensionComplementaryActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseExtensionComplementaryActivitiesDataRepository.courseExtensionComplementaryActivitiesData[0].year).toBe(2025);
  });
});
