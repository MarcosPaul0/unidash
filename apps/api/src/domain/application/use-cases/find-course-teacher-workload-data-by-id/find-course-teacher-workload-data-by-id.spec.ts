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
import { FindCourseTeacherWorkloadDataByIdUseCase } from "./find-course-teacher-workload-data-by-id";

let inCourseTeacherWorkloadDataRepository: InMemoryCourseTeacherWorkloadDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseTeacherWorkloadDataByIdUseCase;

describe("Find CourseTeacherWorkloadData By Id", () => {
  beforeEach(() => {
    inCourseTeacherWorkloadDataRepository = new InMemoryCourseTeacherWorkloadDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseTeacherWorkloadDataByIdUseCase(
      inCourseTeacherWorkloadDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course teacher workload data to an admin", async () => {
    const courseTeacherWorkloadData = makeCourseTeacherWorkloadData({}, new UniqueEntityId("courseTeacherWorkloadData-1"));
    await inCourseTeacherWorkloadDataRepository.create(courseTeacherWorkloadData);

    const result = await sut.execute({
      courseTeacherWorkloadDataId: "courseTeacherWorkloadData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseTeacherWorkloadData });
  });

  it("COV-07 should return the course teacher workload data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseTeacherWorkloadData = makeCourseTeacherWorkloadData({}, new UniqueEntityId("courseTeacherWorkloadData-1"));
    await inCourseTeacherWorkloadDataRepository.create(courseTeacherWorkloadData);

    const result = await sut.execute({
      courseTeacherWorkloadDataId: "courseTeacherWorkloadData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseTeacherWorkloadData });
  });

  it("COV-06 should return ResourceNotFoundError when the course teacher workload data does not exist", async () => {
    const result = await sut.execute({
      courseTeacherWorkloadDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseTeacherWorkloadData = makeCourseTeacherWorkloadData({}, new UniqueEntityId("courseTeacherWorkloadData-1"));
    await inCourseTeacherWorkloadDataRepository.create(courseTeacherWorkloadData);

    const result = await sut.execute({
      courseTeacherWorkloadDataId: "courseTeacherWorkloadData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
