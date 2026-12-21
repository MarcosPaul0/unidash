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
import { FindCourseTeachingComplementaryActivitiesDataByIdUseCase } from "./find-course-teaching-complementary-activities-data-by-id";

let inCourseTeachingComplementaryActivitiesDataRepository: InMemoryCourseTeachingComplementaryActivitiesDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseTeachingComplementaryActivitiesDataByIdUseCase;

describe("Find CourseTeachingComplementaryActivitiesData By Id", () => {
  beforeEach(() => {
    inCourseTeachingComplementaryActivitiesDataRepository = new InMemoryCourseTeachingComplementaryActivitiesDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseTeachingComplementaryActivitiesDataByIdUseCase(
      inCourseTeachingComplementaryActivitiesDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course teaching complementary activities data to an admin", async () => {
    const courseTeachingComplementaryActivitiesData = makeCourseTeachingComplementaryActivitiesData({}, new UniqueEntityId("courseTeachingComplementaryActivitiesData-1"));
    await inCourseTeachingComplementaryActivitiesDataRepository.create(courseTeachingComplementaryActivitiesData);

    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "courseTeachingComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseTeachingComplementaryActivitiesData });
  });

  it("COV-07 should return the course teaching complementary activities data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseTeachingComplementaryActivitiesData = makeCourseTeachingComplementaryActivitiesData({}, new UniqueEntityId("courseTeachingComplementaryActivitiesData-1"));
    await inCourseTeachingComplementaryActivitiesDataRepository.create(courseTeachingComplementaryActivitiesData);

    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "courseTeachingComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseTeachingComplementaryActivitiesData });
  });

  it("COV-06 should return ResourceNotFoundError when the course teaching complementary activities data does not exist", async () => {
    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseTeachingComplementaryActivitiesData = makeCourseTeachingComplementaryActivitiesData({}, new UniqueEntityId("courseTeachingComplementaryActivitiesData-1"));
    await inCourseTeachingComplementaryActivitiesDataRepository.create(courseTeachingComplementaryActivitiesData);

    const result = await sut.execute({
      courseTeachingComplementaryActivitiesDataId: "courseTeachingComplementaryActivitiesData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
