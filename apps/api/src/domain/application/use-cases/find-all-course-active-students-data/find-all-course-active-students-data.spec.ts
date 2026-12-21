import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { InMemoryCourseActiveStudentsDataRepository } from "test/repositories/in-memory-course-active-students-data-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { makeCourseActiveStudentsData } from "test/factories/make-course-active-students-data";
import { FindAllCourseActiveStudentsDataUseCase } from "./find-all-course-active-students-data";

let inMemoryCourseActiveStudentsDataRepository: InMemoryCourseActiveStudentsDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindAllCourseActiveStudentsDataUseCase;

describe("Find All Course Active Students Data", () => {
  beforeEach(() => {
    inMemoryCourseActiveStudentsDataRepository =
      new InMemoryCourseActiveStudentsDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindAllCourseActiveStudentsDataUseCase(
      inMemoryCourseActiveStudentsDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should return the course's data paginated to an admin", async () => {
    const data1 = makeCourseActiveStudentsData({ courseId: "course-1" });
    const data2 = makeCourseActiveStudentsData({ courseId: "course-1" });
    const data3 = makeCourseActiveStudentsData({ courseId: "course-1" });
    const otherCourseData = makeCourseActiveStudentsData({
      courseId: "course-2",
    });

    inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData.push(
      data1,
      data2,
      data3,
      otherCourseData
    );

    const result = await sut.execute({
      courseId: "course-1",
      pagination: { page: 1, itemsPerPage: 2 },
      filters: {},
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseActiveStudentsData: [data1, data2],
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("COV-07 should filter the course's data by year and semester", async () => {
    const match = makeCourseActiveStudentsData({
      courseId: "course-1",
      year: 2024,
      semester: "second",
    });
    const otherYear = makeCourseActiveStudentsData({
      courseId: "course-1",
      year: 2023,
      semester: "second",
    });
    const otherSemester = makeCourseActiveStudentsData({
      courseId: "course-1",
      year: 2024,
      semester: "first",
    });

    inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData.push(
      match,
      otherYear,
      otherSemester
    );

    const result = await sut.execute({
      courseId: "course-1",
      pagination: { page: 1, itemsPerPage: 10 },
      filters: { year: 2024, semester: "second" },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.value).toEqual({
      courseActiveStudentsData: [match],
      totalItems: 1,
      totalPages: 1,
    });
  });

  it("COV-07 should return the data to the course manager teacher", async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: "courseManagerTeacher",
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const data = makeCourseActiveStudentsData({
      courseId: teacherCourse.courseId,
    });
    inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData.push(
      data
    );

    const result = await sut.execute({
      courseId: teacherCourse.courseId,
      pagination: { page: 1, itemsPerPage: 10 },
      filters: {},
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseActiveStudentsData: [data],
      totalItems: 1,
      totalPages: 1,
    });
  });

  it("COV-08 should return NotAllowedError when the teacher is not the course manager", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const result = await sut.execute({
      courseId: teacherCourse.courseId,
      pagination: { page: 1, itemsPerPage: 10 },
      filters: {},
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });

  it("COV-08 should return NotAllowedError when the session user is a student", async () => {
    const result = await sut.execute({
      courseId: "course-1",
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
