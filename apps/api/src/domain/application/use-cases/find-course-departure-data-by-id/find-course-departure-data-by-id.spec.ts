import { UniqueEntityId } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { InMemoryCourseDepartureDataRepository } from "test/repositories/in-memory-course-departure-data-repository";
import { makeCourseDepartureData } from "test/factories/make-course-departure-data";
import { FindCourseDepartureDataByIdUseCase } from "./find-course-departure-data-by-id";

let inCourseDepartureDataRepository: InMemoryCourseDepartureDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindCourseDepartureDataByIdUseCase;

describe("Find CourseDepartureData By Id", () => {
  beforeEach(() => {
    inCourseDepartureDataRepository = new InMemoryCourseDepartureDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindCourseDepartureDataByIdUseCase(
      inCourseDepartureDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course departure data to an admin", async () => {
    const courseDepartureData = makeCourseDepartureData({}, new UniqueEntityId("courseDepartureData-1"));
    await inCourseDepartureDataRepository.create(courseDepartureData);

    const result = await sut.execute({
      courseDepartureDataId: "courseDepartureData-1",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseDepartureData });
  });

  it("COV-07 should return the course departure data to a teacher", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    const courseDepartureData = makeCourseDepartureData({}, new UniqueEntityId("courseDepartureData-1"));
    await inCourseDepartureDataRepository.create(courseDepartureData);

    const result = await sut.execute({
      courseDepartureDataId: "courseDepartureData-1",
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courseDepartureData });
  });

  it("COV-06 should return ResourceNotFoundError when the course departure data does not exist", async () => {
    const result = await sut.execute({
      courseDepartureDataId: "non-existent-id",
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const courseDepartureData = makeCourseDepartureData({}, new UniqueEntityId("courseDepartureData-1"));
    await inCourseDepartureDataRepository.create(courseDepartureData);

    const result = await sut.execute({
      courseDepartureDataId: "courseDepartureData-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
