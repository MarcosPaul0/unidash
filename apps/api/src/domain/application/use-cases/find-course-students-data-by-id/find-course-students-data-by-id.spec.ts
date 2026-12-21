import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseStudentsDataRepository } from "test/repositories/in-memory-course-students-data-repository";
import { makeCourseStudentsData } from "test/factories/make-course-students-data";
import { FindCourseStudentsDataByIdUseCase } from "./find-course-students-data-by-id";

let inCourseStudentsDataRepository: InMemoryCourseStudentsDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseStudentsDataByIdUseCase;

describe("Find CourseStudentsData By Id", () => {
  beforeEach(() => {
    inCourseStudentsDataRepository = new InMemoryCourseStudentsDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseStudentsDataByIdUseCase(
      inCourseStudentsDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course students data to an admin", async () => {
    const courseStudentsData = makeCourseStudentsData({}, new UniqueEntityId("courseStudentsData-1"));
    await inCourseStudentsDataRepository.create(courseStudentsData);

    const result = await sut.execute({
      courseStudentsDataId: "courseStudentsData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseStudentsData });
  });

  it("COV-07 should return the course students data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseStudentsData = makeCourseStudentsData({}, new UniqueEntityId("courseStudentsData-1"));
    await inCourseStudentsDataRepository.create(courseStudentsData);

    const result = await sut.execute({
      courseStudentsDataId: "courseStudentsData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseStudentsData });
  });

  it("COV-06 should return ResourceNotFoundError when the course students data does not exist", async () => {
    const result = await sut.execute({
      courseStudentsDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseStudentsData = makeCourseStudentsData({}, new UniqueEntityId("courseStudentsData-1"));
    await inCourseStudentsDataRepository.create(courseStudentsData);

    const result = await sut.execute({
      courseStudentsDataId: "courseStudentsData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
