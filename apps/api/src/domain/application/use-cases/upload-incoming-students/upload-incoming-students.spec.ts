import pdfParse from 'pdf-parse';
import { MockInstance } from 'vitest';
import { NotAllowedError } from '@/core/errors/errors/not-allowed-error';
import { AuthorizationService } from '@/infra/authorization/authorization.service';
import { StudentExtractorService } from '../../services/student-extractor.service';
import { SendIncomingStudentRegistrationNotificationParams } from '../../notification-sender/notification-sender';
import { InvalidStudentPdfError } from '../errors/invalid-students-pdf-error';
import { InMemoryTeacherCoursesRepository } from 'test/repositories/in-memory-teacher-courses-repository';
import { InMemoryStudentsRepository } from 'test/repositories/in-memory-students-repository';
import { InMemoryRegisterStudentIncomingDataTokensRepository } from 'test/repositories/in-memory-register-student-incoming-data-tokens-repository';
import { FakeNotificationSender } from 'test/notification-sender/fake-notification-sender';
import { FakeHasher } from 'test/cryptography/fake-hasher';
import { makeFakeEnvService } from 'test/env/fake-env-service';
import { makeAdmin } from 'test/factories/make-admin';
import { makeStudent } from 'test/factories/make-student';
import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeSessionUser } from 'test/factories/make-session-user';
import {
  INCOMING_STUDENTS_REPORT_2026,
  INCOMING_STUDENTS_REPORT_2026_EMPTY,
  INCOMING_STUDENTS_REPORT_WITHOUT_2026,
} from 'test/fixtures/incoming-students-report';
import { UploadIncomingStudentsUseCase } from './upload-incoming-students';

vi.mock('pdf-parse', () => ({ default: vi.fn() }));

const NOW = new Date(2026, 1, 10, 12, 0, 0);
const DAY_IN_MS = 24 * 60 * 60 * 1000;

let inMemoryStudentsRepository: InMemoryStudentsRepository;
let inMemoryTokensRepository: InMemoryRegisterStudentIncomingDataTokensRepository;
let inMemoryTeacherCoursesRepository: InMemoryTeacherCoursesRepository;
let sendIncomingStudentRegistrationNotificationSpy: MockInstance<
  (params: SendIncomingStudentRegistrationNotificationParams) => Promise<void>
>;
let sut: UploadIncomingStudentsUseCase;

function pdfWithText(text: string) {
  vi.mocked(pdfParse).mockResolvedValue({ text } as Awaited<
    ReturnType<typeof pdfParse>
  >);
}

describe('Upload Incoming Students', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);

    inMemoryStudentsRepository = new InMemoryStudentsRepository();
    inMemoryTokensRepository =
      new InMemoryRegisterStudentIncomingDataTokensRepository();
    inMemoryTeacherCoursesRepository = new InMemoryTeacherCoursesRepository();
    const notificationSender = new FakeNotificationSender();
    sendIncomingStudentRegistrationNotificationSpy = vi.spyOn(
      notificationSender,
      'sendIncomingStudentRegistrationNotification',
    );

    sut = new UploadIncomingStudentsUseCase(
      inMemoryStudentsRepository,
      inMemoryTokensRepository,
      new StudentExtractorService(),
      new AuthorizationService(inMemoryTeacherCoursesRepository),
      notificationSender,
      new FakeHasher(),
      makeFakeEnvService({ JWT_INCOMING_STUDENT_EXPIRATION_DAYS: 7 }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('COV-07 should register the current year students of the report as incoming students of the course', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);

    const result = await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ students: inMemoryStudentsRepository.items });
    expect(
      inMemoryStudentsRepository.items.map((student) => ({
        matriculation: student.matriculation,
        name: student.name,
        email: student.email,
        courseId: student.courseId,
        type: student.type,
        role: student.role,
        password: student.password,
      })),
    ).toEqual([
      {
        matriculation: '2026000001',
        name: 'Maria da Silva',
        email: 'maria@example.com',
        courseId: 'course-1',
        type: 'incomingStudent',
        role: 'student',
        password: `${FakeHasher.GENERATED_PASSWORD}-hashed`,
      },
      {
        matriculation: '2026000002',
        name: 'João de Souza Pereira',
        email: 'joao@example.com',
        courseId: 'course-1',
        type: 'incomingStudent',
        role: 'student',
        password: `${FakeHasher.GENERATED_PASSWORD}-hashed`,
      },
    ]);
  });

  it('COV-07 should create an incoming data token per registered student valid for the configured days', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);

    await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    const students = inMemoryStudentsRepository.items;
    expect(inMemoryTokensRepository.items).toHaveLength(2);
    inMemoryTokensRepository.items.forEach((token, index) => {
      expect(token.userId).toEqual(students[index].id);
      expect(token.actionType).toBe('registerStudentIncomingData');
      expect(token.expiresAt.getTime()).toBe(NOW.getTime() + 7 * DAY_IN_MS);
    });
  });

  it('COV-07 should e-mail each registered student the generated password and the token', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);

    await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    const [token1, token2] = inMemoryTokensRepository.items;
    expect(
      sendIncomingStudentRegistrationNotificationSpy.mock.calls.map(
        ([params]) => params,
      ),
    ).toEqual([
      {
        name: 'Maria da Silva',
        email: 'maria@example.com',
        password: FakeHasher.GENERATED_PASSWORD,
        incomingStudentToken: token1.token,
      },
      {
        name: 'João de Souza Pereira',
        email: 'joao@example.com',
        password: FakeHasher.GENERATED_PASSWORD,
        incomingStudentToken: token2.token,
      },
    ]);
  });

  it('COV-07 should skip a student whose matriculation is already registered', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);
    const existing = makeStudent({ matriculation: '2026000001' });
    inMemoryStudentsRepository.items.push(existing);

    const result = await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    if (result.isRight()) {
      expect(
        result.value.students.map((student) => student.matriculation),
      ).toEqual(['2026000002']);
    }
    expect(inMemoryStudentsRepository.items).toHaveLength(2);
    expect(inMemoryStudentsRepository.items[0]).toBe(existing);
    expect(inMemoryTokensRepository.items).toHaveLength(1);
    expect(sendIncomingStudentRegistrationNotificationSpy).toHaveBeenCalledTimes(
      1,
    );
  });

  it('COV-07 should let the course manager teacher upload the report', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);
    const teacherCourse = makeTeacherCourse({
      teacherRole: 'courseManagerTeacher',
    });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const result = await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: teacherCourse.courseId,
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryStudentsRepository.items).toHaveLength(2);
  });

  it('COV-06 should return InvalidStudentPdfError when the report has no block for the current year', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_WITHOUT_2026);

    const result = await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(InvalidStudentPdfError);
    expect(inMemoryStudentsRepository.items).toHaveLength(0);
  });

  it('COV-06 should return InvalidStudentPdfError when the current year block has no students', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026_EMPTY);

    const result = await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(InvalidStudentPdfError);
    expect(inMemoryStudentsRepository.items).toHaveLength(0);
  });

  it('COV-08 should not register students when the teacher is not the course manager', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);
    const teacherCourse = makeTeacherCourse({ teacherRole: 'normalTeacher' });
    inMemoryTeacherCoursesRepository.teacherCourses.push(teacherCourse);

    const result = await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: teacherCourse.courseId,
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(teacherCourse.teacher),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryStudentsRepository.items).toHaveLength(0);
    expect(sendIncomingStudentRegistrationNotificationSpy).not.toHaveBeenCalled();
  });

  it('COV-08 should not register students when the session user is a student', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);

    const result = await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeStudent()),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryStudentsRepository.items).toHaveLength(0);
  });

  it('COV-15 should turn into regular students only the incoming students of the uploaded course', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);
    const previousIncoming = makeStudent({
      courseId: 'course-1',
      type: 'incomingStudent',
    });
    const otherCourseIncoming = makeStudent({
      courseId: 'course-2',
      type: 'incomingStudent',
    });
    inMemoryStudentsRepository.items.push(previousIncoming, otherCourseIncoming);

    const result = await sut.execute({
      data: {
        clearIncomingStudents: true,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(previousIncoming.type).toBe('regularStudent');
    expect(otherCourseIncoming.type).toBe('incomingStudent');
  });

  it('COV-15 should finish turning the previous incoming students into regular students before registering the uploaded ones', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);
    const previousIncoming = makeStudent({
      courseId: 'course-1',
      type: 'incomingStudent',
    });
    inMemoryStudentsRepository.items.push(previousIncoming);

    const typesWhenFirstUploadedStudentIsCreated: string[] = [];
    const originalCreate = inMemoryStudentsRepository.create.bind(
      inMemoryStudentsRepository
    );
    inMemoryStudentsRepository.create = async (student) => {
      if (typesWhenFirstUploadedStudentIsCreated.length === 0) {
        typesWhenFirstUploadedStudentIsCreated.push(previousIncoming.type);
      }
      await originalCreate(student);
    };
    let saveManyFinished = false;
    const originalSaveMany = inMemoryStudentsRepository.saveMany.bind(
      inMemoryStudentsRepository
    );
    inMemoryStudentsRepository.saveMany = async (students) => {
      await new Promise((resolve) => setImmediate(resolve));
      await originalSaveMany(students);
      saveManyFinished = true;
    };

    const result = await sut.execute({
      data: {
        clearIncomingStudents: true,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(result.isRight()).toBe(true);
    expect(saveManyFinished).toBe(true);
    expect(typesWhenFirstUploadedStudentIsCreated).toEqual(['regularStudent']);
  });

  it('COV-15 should keep the incoming students of the course when clearIncomingStudents is false', async () => {
    pdfWithText(INCOMING_STUDENTS_REPORT_2026);
    const previousIncoming = makeStudent({
      courseId: 'course-1',
      type: 'incomingStudent',
    });
    inMemoryStudentsRepository.items.push(previousIncoming);

    await sut.execute({
      data: {
        clearIncomingStudents: false,
        courseId: 'course-1',
        incomingStudentsBuffer: Buffer.from('pdf'),
      },
      sessionUser: makeSessionUser(makeAdmin()),
    });

    expect(previousIncoming.type).toBe('incomingStudent');
  });
});
