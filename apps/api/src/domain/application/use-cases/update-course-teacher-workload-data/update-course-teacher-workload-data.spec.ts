import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseTeacherWorkloadDataRepository } from "test/repositories/in-memory-course-teacher-workload-data-repository";
import { makeCourseTeacherWorkloadData } from "test/factories/make-course-teacher-workload-data";
import { UpdateCourseTeacherWorkloadDataUseCase } from "./update-course-teacher-workload-data";

let inCourseTeacherWorkloadDataRepository: InMemoryCourseTeacherWorkloadDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: UpdateCourseTeacherWorkloadDataUseCase;

describe("Update CourseTeacherWorkloadData", () => {
  beforeEach(() => {
    inCourseTeacherWorkloadDataRepository = new InMemoryCourseTeacherWorkloadDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new UpdateCourseTeacherWorkloadDataUseCase(
      inCourseTeacherWorkloadDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should let an admin update the course teacher workload data", async () => {
    const courseTeacherWorkloadData = makeCourseTeacherWorkloadData({ year: 2025 }, new UniqueEntityId("courseTeacherWorkloadData-1"));
    await inCourseTeacherWorkloadDataRepository.create(courseTeacherWorkloadData);

    const result = await sut.execute({
      courseTeacherWorkloadDataId: "courseTeacherWorkloadData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseTeacherWorkloadData: inCourseTeacherWorkloadDataRepository.courseTeacherWorkloadData[0] });
    expect(inCourseTeacherWorkloadDataRepository.courseTeacherWorkloadData[0].year).toBe(2030);
  });

  it("COV-07 should let the course manager teacher update the course teacher workload data", async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: "courseManagerTeacher",
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseTeacherWorkloadData = makeCourseTeacherWorkloadData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseTeacherWorkloadData-1")
    );
    await inCourseTeacherWorkloadDataRepository.create(courseTeacherWorkloadData);

    const result = await sut.execute({
      courseTeacherWorkloadDataId: "courseTeacherWorkloadData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(inCourseTeacherWorkloadDataRepository.courseTeacherWorkloadData[0].year).toBe(2030);
  });

  it("COV-06 should return ResourceNotFoundError when the course teacher workload data does not exist", async () => {
    const result = await sut.execute({
      courseTeacherWorkloadDataId: "non-existent-id",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should not update when the teacher is not the course manager", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const courseTeacherWorkloadData = makeCourseTeacherWorkloadData(
      { year: 2025, courseId: teacherCourse.courseId },
      new UniqueEntityId("courseTeacherWorkloadData-1")
    );
    await inCourseTeacherWorkloadDataRepository.create(courseTeacherWorkloadData);

    const result = await sut.execute({
      courseTeacherWorkloadDataId: "courseTeacherWorkloadData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseTeacherWorkloadDataRepository.courseTeacherWorkloadData[0].year).toBe(2025);
  });

  it("COV-08 should not update when the session user is a student", async () => {
    const courseTeacherWorkloadData = makeCourseTeacherWorkloadData({ year: 2025 }, new UniqueEntityId("courseTeacherWorkloadData-1"));
    await inCourseTeacherWorkloadDataRepository.create(courseTeacherWorkloadData);

    const result = await sut.execute({
      courseTeacherWorkloadDataId: "courseTeacherWorkloadData-1",
      data: { year: 2030 },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inCourseTeacherWorkloadDataRepository.courseTeacherWorkloadData[0].year).toBe(2025);
  });
});
