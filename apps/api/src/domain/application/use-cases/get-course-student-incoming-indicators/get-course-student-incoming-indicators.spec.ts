import { InMemoryStudentsRepository } from 'test/repositories/in-memory-students-repository';
import { InMemoryStudentIncomingDataRepository } from 'test/repositories/in-memory-student-incoming-data-repository';
import { makeStudent } from 'test/factories/make-student';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';
import { GetCourseStudentIncomingIndicatorsUseCase } from './get-course-student-incoming-indicators';

let inMemoryStudentsRepository: InMemoryStudentsRepository;
let inMemoryStudentIncomingDataRepository: InMemoryStudentIncomingDataRepository;
let sut: GetCourseStudentIncomingIndicatorsUseCase;

describe('Get Course Student Incoming Indicators', () => {
  beforeEach(() => {
    inMemoryStudentsRepository = new InMemoryStudentsRepository();
    inMemoryStudentIncomingDataRepository =
      new InMemoryStudentIncomingDataRepository(inMemoryStudentsRepository);

    sut = new GetCourseStudentIncomingIndicatorsUseCase(
      inMemoryStudentIncomingDataRepository,
    );
  });

  function addIncomingData(courseId: string, year: number) {
    const student = makeStudent({ courseId });
    inMemoryStudentsRepository.items.push(student);

    const data = makeStudentIncomingData({
      studentId: student.id.toString(),
      year,
    });
    inMemoryStudentIncomingDataRepository.items.push(data);

    return data;
  }

  it('COV-07 should return the incoming data of the course students filtered by year', async () => {
    const data2024 = addIncomingData('course-1', 2024);
    addIncomingData('course-1', 2025);
    addIncomingData('course-2', 2024);

    const result = await sut.execute({
      courseId: 'course-1',
      filters: { year: 2024 },
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ studentIncomingData: [data2024] });
  });

  it('COV-07 should return an empty list when the course has no incoming data', async () => {
    const result = await sut.execute({ courseId: 'course-1' });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({ studentIncomingData: [] });
  });
});
