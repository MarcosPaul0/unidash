import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";
import { NotAllowedError } from "@/core/errors/errors/not-allowed-error";
import { AuthorizationService } from "@/infra/authorization/authorization.service";
import { InMemoryTeacherCoursesRepository } from "test/repositories/in-memory-teacher-courses-repository";
import { InMemoryCoursesRepository } from "test/repositories/in-memory-courses-repository";
import { InMemoryCourseActiveStudentsDataRepository } from "test/repositories/in-memory-course-active-students-data-repository";
import { makeAdmin } from "test/factories/make-admin";
import { makeCourse } from "test/factories/make-course";
import { makeStudent } from "test/factories/make-student";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { makeSessionUser } from "test/factories/make-session-user";
import { makeCourseActiveStudentsData } from "test/factories/make-course-active-students-data";
import { CourseActiveStudentsDataAlreadyExistsError } from "../errors/course-active-students-data-already-exists-error";
import { RegisterCourseActiveStudentsDataUseCase } from "./register-course-active-students-data";

let inMemoryCoursesRepository: InMemoryCoursesRepository;
let inMemoryCourseActiveStudentsDataRepository: InMemoryCourseActiveStudentsDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: RegisterCourseActiveStudentsDataUseCase;

describe("Register Course Active Students Data", () => {
  beforeEach(() => {
    inMemoryCoursesRepository = new InMemoryCoursesRepository();
    inMemoryCourseActiveStudentsDataRepository =
      new InMemoryCourseActiveStudentsDataRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new RegisterCourseActiveStudentsDataUseCase(
      inMemoryCoursesRepository,
      inMemoryCourseActiveStudentsDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository)
    );
  });

  it("COV-07 should register the active students of a period with their ingress years", async () => {
    const course = makeCourse();
    inMemoryCoursesRepository.courses.push(course);

    const result = await sut.execute({
      courseActiveStudentsData: {
        courseId: course.id.toString(),
        year: 2025,
        semester: "first",
        activeStudentsByIngress: [
          { ingressYear: 2022, numberOfStudents: 30 },
          { ingressYear: 2023, numberOfStudents: 40 },
        ],
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);

    const stored =
      inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData;
    expect(stored).toHaveLength(1);
    expect(result.value).toEqual({ courseActiveStudentsData: stored[0] });
    expect(stored[0]).toMatchObject({
      courseId: course.id.toString(),
      year: 2025,
      semester: "first",
    });
    expect(
      stored[0].activeStudentsByIngress.map((item) => ({
        ingressYear: item.ingressYear,
        numberOfStudents: item.numberOfStudents,
      }))
    ).toEqual([
      { ingressYear: 2022, numberOfStudents: 30 },
      { ingressYear: 2023, numberOfStudents: 40 },
    ]);
  });

  it("COV-07 should let the course manager teacher register", async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: "courseManagerTeacher",
    });
    inMemoryCoursesRepository.courses.push(teacherCourse.course);
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const result = await sut.execute({
      courseActiveStudentsData: {
        courseId: teacherCourse.courseId,
        year: 2025,
        semester: "first",
        activeStudentsByIngress: [],
      },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(
      inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData
    ).toHaveLength(1);
  });

  it("COV-06 should return ResourceNotFoundError when the course does not exist", async () => {
    const result = await sut.execute({
      courseActiveStudentsData: {
        courseId: "non-existent-course",
        year: 2025,
        semester: "first",
        activeStudentsByIngress: [],
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(
      inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData
    ).toHaveLength(0);
  });

  it("COV-06 should return CourseActiveStudentsDataAlreadyExistsError when the period is already registered", async () => {
    const course = makeCourse();
    inMemoryCoursesRepository.courses.push(course);
    inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData.push(
      makeCourseActiveStudentsData({
        courseId: course.id.toString(),
        year: 2025,
        semester: "first",
      })
    );

    const result = await sut.execute({
      courseActiveStudentsData: {
        courseId: course.id.toString(),
        year: 2025,
        semester: "first",
        activeStudentsByIngress: [],
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(
      CourseActiveStudentsDataAlreadyExistsError
    );
    expect(
      inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData
    ).toHaveLength(1);
  });

  it("COV-08 should not register when the teacher is not the course manager", async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: "normalTeacher" });
    inMemoryCoursesRepository.courses.push(teacherCourse.course);
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const result = await sut.execute({
      courseActiveStudentsData: {
        courseId: teacherCourse.courseId,
        year: 2025,
        semester: "first",
        activeStudentsByIngress: [],
      },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(
      inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData
    ).toHaveLength(0);
  });

  it("COV-08 should not register when the session user is a student", async () => {
    const course = makeCourse();
    inMemoryCoursesRepository.courses.push(course);

    const result = await sut.execute({
      courseActiveStudentsData: {
        courseId: course.id.toString(),
        year: 2025,
        semester: "first",
        activeStudentsByIngress: [],
      },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(
      inMemoryCourseActiveStudentsDataRepository.courseActiveStudentsData
    ).toHaveLength(0);
  });
});
