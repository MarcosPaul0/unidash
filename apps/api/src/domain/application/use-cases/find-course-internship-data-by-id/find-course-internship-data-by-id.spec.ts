import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseInternshipDataRepository } from "test/repositories/in-memory-course-internship-data-repository copy";
import { makeCourseInternshipData } from "test/factories/make-course-internship-data";
import { FindCourseInternshipDataByIdUseCase } from "./find-course-internship-data-by-id";

let inCourseInternshipDataRepository: InMemoryCourseInternshipDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseInternshipDataByIdUseCase;

describe("Find CourseInternshipData By Id", () => {
  beforeEach(() => {
    inCourseInternshipDataRepository = new InMemoryCourseInternshipDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseInternshipDataByIdUseCase(
      inCourseInternshipDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course internship data to an admin", async () => {
    const courseInternshipData = makeCourseInternshipData({}, new UniqueEntityId("courseInternshipData-1"));
    await inCourseInternshipDataRepository.create(courseInternshipData);

    const result = await sut.execute({
      courseInternshipDataId: "courseInternshipData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseInternshipData });
  });

  it("COV-07 should return the course internship data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseInternshipData = makeCourseInternshipData({}, new UniqueEntityId("courseInternshipData-1"));
    await inCourseInternshipDataRepository.create(courseInternshipData);

    const result = await sut.execute({
      courseInternshipDataId: "courseInternshipData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseInternshipData });
  });

  it("COV-06 should return ResourceNotFoundError when the course internship data does not exist", async () => {
    const result = await sut.execute({
      courseInternshipDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseInternshipData = makeCourseInternshipData({}, new UniqueEntityId("courseInternshipData-1"));
    await inCourseInternshipDataRepository.create(courseInternshipData);

    const result = await sut.execute({
      courseInternshipDataId: "courseInternshipData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
