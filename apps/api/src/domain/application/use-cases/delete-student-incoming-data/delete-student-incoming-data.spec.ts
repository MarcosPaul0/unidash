import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { NotAllowedError } from '@/core/errors/errors/not-allowed-error';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { AuthorizationService } from '@/infra/authorization/authorization.service';
import { InMemoryTeacherCoursesRepository } from 'test/repositories/in-memory-teacher-courses-repository';
import { InMemoryStudentsRepository } from 'test/repositories/in-memory-students-repository';
import { InMemoryStudentIncomingDataRepository } from 'test/repositories/in-memory-student-incoming-data-repository';
import { makeAdmin } from 'test/factories/make-admin';
import { makeStudent } from 'test/factories/make-student';
import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeSessionUser } from 'test/factories/make-session-user';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';
import { DeleteStudentIncomingDataUseCase } from './delete-student-incoming-data';

let inMemoryStudentsRepository: InMemoryStudentsRepository;
let inMemoryStudentIncomingDataRepository: InMemoryStudentIncomingDataRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sut: DeleteStudentIncomingDataUseCase;

describe('Delete Student Incoming Data', () => {
  beforeEach(() => {
    inMemoryStudentsRepository = new InMemoryStudentsRepository();
    inMemoryStudentIncomingDataRepository =
      new InMemoryStudentIncomingDataRepository(inMemoryStudentsRepository);
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();

    sut = new DeleteStudentIncomingDataUseCase(
      inMemoryStudentsRepository,
      inMemoryStudentIncomingDataRepository,
      new AuthorizationService(inMemoryTeacherCoursesRepository),
    );
  });

  function addIncomingData(courseId: string) {
    const student = makeStudent({ courseId });
    inMemoryStudentsRepository.items.push(student);

    const data = makeStudentIncomingData(
      { studentId: student.id.toString() },
      new UniqueEntityId('student-incoming-data-1'),
    );
    inMemoryStudentIncomingDataRepository.items.push(data);

    return data;
  }

  it('COV-07 should let an admin delete the incoming data', async () => {
    addIncomingData('course-1');

    const result = await sut.execute({
      studentIncomingDataId: 'student-incoming-data-1',
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({});
    expect(inMemoryStudentIncomingDataRepository.items).toHaveLength(0);
  });

  it('COV-07 should let the course manager teacher of the student course delete the incoming data', async () => {
    const teacherCourse = makeTeacherCourse({
      teacherRole: 'courseManagerTeacher',
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);
    addIncomingData(teacherCourse.courseId);

    const result = await sut.execute({
      studentIncomingDataId: 'student-incoming-data-1',
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryStudentIncomingDataRepository.items).toHaveLength(0);
  });

  it('COV-06 should return ResourceNotFoundError when the incoming data does not exist', async () => {
    const result = await sut.execute({
      studentIncomingDataId: 'non-existent-id',
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it('COV-06 should return ResourceNotFoundError and keep the data when its student does not exist', async () => {
    const data = makeStudentIncomingData(
      { studentId: 'non-existent-student' },
      new UniqueEntityId('student-incoming-data-1'),
    );
    inMemoryStudentIncomingDataRepository.items.push(data);

    const result = await sut.execute({
      studentIncomingDataId: 'student-incoming-data-1',
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(inMemoryStudentIncomingDataRepository.items).toEqual([data]);
  });

  it('COV-08 should not delete when the teacher is not the course manager of the student course', async () => {
    const teacherCourse = makeTeacherCourse({ teacherRole: 'normalTeacher' });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);
    const data = addIncomingData(teacherCourse.courseId);

    const result = await sut.execute({
      studentIncomingDataId: 'student-incoming-data-1',
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryStudentIncomingDataRepository.items).toEqual([data]);
  });

  it('COV-08 should not delete when the session user is a student', async () => {
    const data = addIncomingData('course-1');

    const result = await sut.execute({
      studentIncomingDataId: 'student-incoming-data-1',
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryStudentIncomingDataRepository.items).toEqual([data]);
  });
});
