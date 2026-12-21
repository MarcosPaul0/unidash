import { NotAllowedError } from '@/core/errors/errors/not-allowed-error';
import { AuthorizationService } from '@/infra/authorization/authorization.service';
import { InMemoryTeacherCoursesRepository } from 'test/repositories/in-memory-teacher-courses-repository';
import { InMemoryStudentsRepository } from 'test/repositories/in-memory-students-repository';
import { InMemoryStudentIncomingDataRepository } from 'test/repositories/in-memory-student-incoming-data-repository';
import { makeAdmin } from 'test/factories/make-admin';
import { makeStudent } from 'test/factories/make-student';
import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeSessionUser } from 'test/factories/make-session-user';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';
import { FindAllStudentIncomingDataUseCase } from './find-all-student-incoming-data';

let inMemoryStudentsRepository: InMemoryStudentsRepository;
let inMemoryStudentIncomingDataRepository: InMemoryStudentIncomingDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: FindAllStudentIncomingDataUseCase;

describe('Find All Student Incoming Data', () => {
  beforeEach(() => {
    inMemoryStudentsRepository = new InMemoryStudentsRepository();
    inMemoryStudentIncomingDataRepository =
      new InMemoryStudentIncomingDataRepository(inMemoryStudentsRepository);
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new FindAllStudentIncomingDataUseCase(
      inMemoryStudentIncomingDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository),
    );
  });

  function addIncomingData(courseId: string, year = 2025) {
    const student = makeStudent({ courseId });
    inMemoryStudentsRepository.items.push(student);

    const data = makeStudentIncomingData({
      studentId: student.id.toString(),
      year,
    });
    inMemoryStudentIncomingDataRepository.items.push(data);

    return data;
  }

  it('COV-07 should return the incoming data of the course students to an admin', async () => {
    const data1 = addIncomingData('course-1');
    const data2 = addIncomingData('course-1');
    addIncomingData('course-2');

    const result = await sut.execute({
      courseId: 'course-1',
      pagination: { page: 1, itemsPerPage: 10 },
      filters: {},
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      studentIncomingData: [data1, data2],
      totalItems: 2,
      totalPages: 1,
    });
  });

  it('COV-07 should filter the incoming data by year for the course manager teacher', async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: 'courseManagerTeacher',
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const data2024 = addIncomingData(teacherCourse.courseId, 2024);
    addIncomingData(teacherCourse.courseId, 2025);

    const result = await sut.execute({
      courseId: teacherCourse.courseId,
      pagination: { page: 1, itemsPerPage: 10 },
      filters: { year: 2024 },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      studentIncomingData: [data2024],
      totalItems: 1,
      totalPages: 1,
    });
  });

  it('COV-08 should return NotAllowedError when the teacher is not the course manager', async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: 'normalTeacher' });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const result = await sut.execute({
      courseId: teacherCourse.courseId,
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });

  it('COV-08 should return NotAllowedError when the session user is a student', async () => {
    const result = await sut.execute({
      courseId: 'course-1',
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
