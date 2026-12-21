import { NotAllowedError } from '@/core/errors/errors/not-allowed-error';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { AuthorizationService } from '@/infra/authorization/authorization.service';
import { InMemoryTeacherCoursesRepository } from 'test/repositories/in-memory-teacher-courses-repository';
import { InMemoryStudentsRepository } from 'test/repositories/in-memory-students-repository';
import { InMemoryStudentIncomingDataRepository } from 'test/repositories/in-memory-student-incoming-data-repository';
import { makeAdmin } from 'test/factories/make-admin';
import { makeStudent } from 'test/factories/make-student';
import { makeSessionUser } from 'test/factories/make-session-user';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';
import { CheckIncomingStudentRespondedUseCase } from './check-incoming-student-responded';

let inMemoryStudentsRepository: InMemoryStudentsRepository;
let inMemoryStudentIncomingDataRepository: InMemoryStudentIncomingDataRepository;
let sut: CheckIncomingStudentRespondedUseCase;

describe('Check Incoming Student Responded', () => {
  beforeEach(() => {
    inMemoryStudentsRepository = new InMemoryStudentsRepository();
    inMemoryStudentIncomingDataRepository =
      new InMemoryStudentIncomingDataRepository(inMemoryStudentsRepository);

    sut = new CheckIncomingStudentRespondedUseCase(
      inMemoryStudentsRepository,
      inMemoryStudentIncomingDataRepository,
      new AuthorizationService(new InMemoryTeacherCoursesRepository()),
    );
  });

  it('COV-07 should return wasAnswered true when the incoming student has incoming data', async () => {
    const student = makeStudent({ type: 'incomingStudent' });
    inMemoryStudentsRepository.items.push(student);
    inMemoryStudentIncomingDataRepository.items.push(
      makeStudentIncomingData({ studentId: student.id.toString() }),
    );

    const result = await sut.execute({ sessionUser: makeSessionUser(student) });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ wasAnswered: true });
  });

  it('COV-07 should return wasAnswered false when the incoming student has no incoming data', async () => {
    const student = makeStudent({ type: 'incomingStudent' });
    inMemoryStudentsRepository.items.push(student);

    const result = await sut.execute({ sessionUser: makeSessionUser(student) });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ wasAnswered: false });
  });

  it('COV-07 should return wasAnswered true for an outgoing student', async () => {
    const student = makeStudent({ type: 'outgoingStudent' });
    inMemoryStudentsRepository.items.push(student);

    const result = await sut.execute({ sessionUser: makeSessionUser(student) });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ wasAnswered: true });
  });

  it('COV-06 should return ResourceNotFoundError when the session student does not exist', async () => {
    const result = await sut.execute({
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it('COV-08 should return NotAllowedError when the session user is not a student', async () => {
    const result = await sut.execute({
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
  });
});
