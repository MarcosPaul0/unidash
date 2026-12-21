import { FindAllCoursesUseCase } from "./find-all-courses";
import { InMemoryCoursesRepository } from "test/repositories/in-memory-courses-repository";
import { makeCourse } from "test/factories/make-course";
import { makeAdmin } from "test/factories/make-admin";
import { makeSessionUser } from "test/factories/make-session-user";
import { makeTeacher } from "test/factories/make-teacher";
import { makeTeacherCourse } from "test/factories/make-teacher-course";
import { InMemoryStudentsRepository } from "test/repositories/in-memory-students-repository";
import { makeStudent } from "test/factories/make-student";
import { ResourceNotFoundError } from "@/core/errors/errors/resource-not-found-error";

let inMemoryCoursesRepository: InMemoryCoursesRepository;
let inMemoryStudentsRepository: InMemoryStudentsRepository;

let sut: FindAllCoursesUseCase;

describe("Find All Courses", () => {
  beforeEach(() => {
    inMemoryCoursesRepository = new InMemoryCoursesRepository();
    inMemoryStudentsRepository = new InMemoryStudentsRepository();

    sut = new FindAllCoursesUseCase(
      inMemoryCoursesRepository,
      inMemoryStudentsRepository
    );
  });

  it("should be able to find all courses with admin session", async () => {
    const admin = makeAdmin();

    const course1 = makeCourse();
    const course2 = makeCourse();
    const course3 = makeCourse();

    inMemoryCoursesRepository.courses.push(course1, course2, course3);

    const result = await sut.execute({
      sessionUser: makeSessionUser(admin),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courses: [course1, course2, course3],
    });
  });

  it("should be able to find all courses with teacher session", async () => {
    const teacher = makeTeacher();

    const course1 = makeCourse();
    const course2 = makeCourse();
    const course3 = makeCourse();

    const teacherCourse = makeTeacherCourse({
      course: course1,
      teacher: teacher,
      courseId: course1.id.toString(),
      teacherId: teacher.id.toString(),
    });

    inMemoryCoursesRepository.courses.push(course1, course2, course3);

    inMemoryCoursesRepository.teacherCourses.push(teacherCourse);

    const result = await sut.execute({
      sessionUser: makeSessionUser(teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courses: [course1],
    });
  });

  it("COV-07 should return only the student's own course with student session", async () => {
    const studentCourse = makeCourse();
    const otherCourse = makeCourse();
    inMemoryCoursesRepository.courses.push(studentCourse, otherCourse);

    const student = makeStudent({ courseId: studentCourse.id.toString() });
    inMemoryStudentsRepository.items.push(student);

    const result = await sut.execute({
      sessionUser: makeSessionUser(student),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ courses: [studentCourse] });
  });

  it("COV-06 should return ResourceNotFoundError when the session student does not exist", async () => {
    inMemoryCoursesRepository.courses.push(makeCourse());

    const result = await sut.execute({
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("COV-06 should return ResourceNotFoundError when the student's course does not exist", async () => {
    const student = makeStudent({ courseId: "non-existent-course" });
    inMemoryStudentsRepository.items.push(student);

    const result = await sut.execute({
      sessionUser: makeSessionUser(student),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });
});
