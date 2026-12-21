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
import { FindCourseActiveStudentsDataByIdUseCase } from "./find-course-active-students-data-by-id";

let inCourseActiveStudentsDataRepository: InMemoryCourseActiveStudentsDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseActiveStudentsDataByIdUseCase;

describe("Find CourseActiveStudentsData By Id", () => {
  beforeEach(() => {
    inCourseActiveStudentsDataRepository = new InMemoryCourseActiveStudentsDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseActiveStudentsDataByIdUseCase(
      inCourseActiveStudentsDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course active students data to an admin", async () => {
    const courseActiveStudentsData = makeCourseActiveStudentsData({}, new UniqueEntityId("courseActiveStudentsData-1"));
    await inCourseActiveStudentsDataRepository.create(courseActiveStudentsData);

    const result = await sut.execute({
      courseActiveStudentsDataId: "courseActiveStudentsData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseActiveStudentsData });
  });

  it("COV-07 should return the course active students data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseActiveStudentsData = makeCourseActiveStudentsData({}, new UniqueEntityId("courseActiveStudentsData-1"));
    await inCourseActiveStudentsDataRepository.create(courseActiveStudentsData);

    const result = await sut.execute({
      courseActiveStudentsDataId: "courseActiveStudentsData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseActiveStudentsData });
  });

  it("COV-06 should return ResourceNotFoundError when the course active students data does not exist", async () => {
    const result = await sut.execute({
      courseActiveStudentsDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseActiveStudentsData = makeCourseActiveStudentsData({}, new UniqueEntityId("courseActiveStudentsData-1"));
    await inCourseActiveStudentsDataRepository.create(courseActiveStudentsData);

    const result = await sut.execute({
      courseActiveStudentsDataId: "courseActiveStudentsData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
