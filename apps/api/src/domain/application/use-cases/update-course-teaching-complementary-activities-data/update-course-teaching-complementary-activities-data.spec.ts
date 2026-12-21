import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseTeachingComplementaryActivitiesDataRepository } from "test/repositories/in-memory-course-teaching-complementary-activities-data-repository";
import { makeCourseTeachingComplementaryActivitiesData } from "test/factories/make-course-teaching-complementary-activities-data";
import { UpdateCourseTeachingComplementaryActivitiesDataUseCase } from "./update-course-teaching-complementary-activities-data";

let inCourseTeachingComplementaryActivitiesDataRepository: InMemoryCourseTeachingComplementaryActivitiesDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: UpdateCourseTeachingComplementaryActivitiesDataUseCase;

describe("Update CourseTeachingComplementaryActivitiesData", () => {
  beforeEach(() => {
    inCourseTeachingComplementaryActivitiesDataRepository = new InMemoryCourseTeachingComplementaryActivitiesDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new UpdateCourseTeachingComplementaryActivitiesDataUseCase(
      inCourseTeachingComplementaryActivitiesDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should let an admin update the course teaching complementary activities data", async () => {
    const courseTeachingComplementaryActivitiesData = makeCourseTeachingComplementaryActivitiesData({ year: 2025 }, new UniqueEntityId("courseTeachingComplementaryActivitiesData-1"));
    await inCourseTeachingComplementaryActivitiesDataRepository.create(courseTeachingComplementaryActivitiesData);

    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "courseTeachingComplementaryActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseTeachingComplementaryActivitiesData: inCourseTeachingComplementaryActivitiesDataRepository.courseTeachingComplementaryActivitiesData[0] });
    expect(inCourseTeachingComplementaryActivitiesDataRepository.courseTeachingComplementaryActivitiesData[0].year).toBe(2030);
  });

  it("COV-07 should let the course manager teacher update the course teaching complementary activities data", async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: "courseManagerTeacher",
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseTeachingComplementaryActivitiesData = makeCourseTeachingComplementaryActivitiesData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseTeachingComplementaryActivitiesData-1")
    );
    await inCourseTeachingComplementaryActivitiesDataRepository.create(courseTeachingComplementaryActivitiesData);

    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "courseTeachingComplementaryActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(inCourseTeachingComplementaryActivitiesDataRepository.courseTeachingComplementaryActivitiesData[0].year).toBe(2030);
  });

  it("COV-06 should return ResourceNotFoundError when the course teaching complementary activities data does not exist", async () => {
    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "non-existent-id",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should not update when the teacher is not the course manager", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseTeachingComplementaryActivitiesData = makeCourseTeachingComplementaryActivitiesData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseTeachingComplementaryActivitiesData-1")
    );
    await inCourseTeachingComplementaryActivitiesDataRepository.create(courseTeachingComplementaryActivitiesData);

    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "courseTeachingComplementaryActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseTeachingComplementaryActivitiesDataRepository.courseTeachingComplementaryActivitiesData[0].year).toBe(2025);
  });

  it("COV-08 should not update when the session user is a student", async () => {
    const courseTeachingComplementaryActivitiesData = makeCourseTeachingComplementaryActivitiesData({ year: 2025 }, new UniqueEntityId("courseTeachingComplementaryActivitiesData-1"));
    await inCourseTeachingComplementaryActivitiesDataRepository.create(courseTeachingComplementaryActivitiesData);

    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "courseTeachingComplementaryActivitiesData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseTeachingComplementaryActivitiesDataRepository.courseTeachingComplementaryActivitiesData[0].year).toBe(2025);
  });
});
