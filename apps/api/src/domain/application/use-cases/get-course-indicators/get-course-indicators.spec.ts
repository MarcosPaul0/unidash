import { InMemoryCourseRegistrationLockDataRepository } from 'test/repositories/in-memory-course-registration-lock-data-repository';
import { makeCourseRegistrationLockData } from 'test/factories/make-course-registration-lock-data';
import { InMemoryCourseStudentsDataRepository } from 'test/repositories/in-memory-course-students-data-repository';
import { makeCourseStudentsData } from 'test/factories/make-course-students-data';
import { InMemoryCourseActiveStudentsDataRepository } from 'test/repositories/in-memory-course-active-students-data-repository';
import { makeCourseActiveStudentsData } from 'test/factories/make-course-active-students-data';
import { InMemoryCourseDepartureDataRepository } from 'test/repositories/in-memory-course-departure-data-repository';
import { makeCourseDepartureData } from 'test/factories/make-course-departure-data';
import { InMemoryCourseTeacherWorkloadDataRepository } from 'test/repositories/in-memory-course-teacher-workload-data-repository';
import { makeCourseTeacherWorkloadData } from 'test/factories/make-course-teacher-workload-data';
import { GetCourseIndicatorsUseCase } from './get-course-indicators';

let courseRegistrationLockDataRepository: InMemoryCourseRegistrationLockDataRepository;
let courseStudentsDataRepository: InMemoryCourseStudentsDataRepository;
let courseActiveStudentsDataRepository: InMemoryCourseActiveStudentsDataRepository;
let courseDepartureDataRepository: InMemoryCourseDepartureDataRepository;
let courseTeacherWorkloadDataRepository: InMemoryCourseTeacherWorkloadDataRepository;
let sut: GetCourseIndicatorsUseCase;

describe('Get Course Indicators', () => {
  beforeEach(() => {
    courseRegistrationLockDataRepository = new InMemoryCourseRegistrationLockDataRepository();
    courseStudentsDataRepository = new InMemoryCourseStudentsDataRepository();
    courseActiveStudentsDataRepository = new InMemoryCourseActiveStudentsDataRepository();
    courseDepartureDataRepository = new InMemoryCourseDepartureDataRepository();
    courseTeacherWorkloadDataRepository = new InMemoryCourseTeacherWorkloadDataRepository();

    sut = new GetCourseIndicatorsUseCase(
      courseRegistrationLockDataRepository,
      courseStudentsDataRepository,
      courseActiveStudentsDataRepository,
      courseDepartureDataRepository,
      courseTeacherWorkloadDataRepository,
    );
  });

  it('COV-07 should return the data of each indicator source for the course filtered by year', async () => {
    const courseRegistrationLockData2024 = makeCourseRegistrationLockData({ courseId: 'course-1', year: 2024 });
    courseRegistrationLockDataRepository.courseRegistrationLockData.push(
      courseRegistrationLockData2024,
      makeCourseRegistrationLockData({ courseId: 'course-1', year: 2025 }),
    );
    const courseStudentsData2024 = makeCourseStudentsData({ courseId: 'course-1', year: 2024 });
    courseStudentsDataRepository.courseStudentsData.push(
      courseStudentsData2024,
      makeCourseStudentsData({ courseId: 'course-1', year: 2025 }),
    );
    const courseActiveStudentsData2024 = makeCourseActiveStudentsData({ courseId: 'course-1', year: 2024 });
    courseActiveStudentsDataRepository.courseActiveStudentsData.push(
      courseActiveStudentsData2024,
      makeCourseActiveStudentsData({ courseId: 'course-1', year: 2025 }),
    );
    const courseDepartureData2024 = makeCourseDepartureData({ courseId: 'course-1', year: 2024 });
    courseDepartureDataRepository.courseDepartureData.push(
      courseDepartureData2024,
      makeCourseDepartureData({ courseId: 'course-1', year: 2025 }),
    );
    const courseTeacherWorkloadData2024 = makeCourseTeacherWorkloadData({ courseId: 'course-1', year: 2024 });
    courseTeacherWorkloadDataRepository.courseTeacherWorkloadData.push(
      courseTeacherWorkloadData2024,
      makeCourseTeacherWorkloadData({ courseId: 'course-1', year: 2025 }),
    );

    const result = await sut.execute({
      courseId: 'course-1',
      filters: { year: 2024 },
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseRegistrationLockData: [courseRegistrationLockData2024],
      courseStudentsData: [courseStudentsData2024],
      courseActiveStudentsData: [courseActiveStudentsData2024],
      courseDepartureData: [courseDepartureData2024],
      courseTeacherWorkloadData: [courseTeacherWorkloadData2024],
    });
  });

  it('COV-07 should return empty lists when the course has no data', async () => {
    const result = await sut.execute({ courseId: 'course-1' });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseRegistrationLockData: [],
      courseStudentsData: [],
      courseActiveStudentsData: [],
      courseDepartureData: [],
      courseTeacherWorkloadData: [],
    });
  });
});
