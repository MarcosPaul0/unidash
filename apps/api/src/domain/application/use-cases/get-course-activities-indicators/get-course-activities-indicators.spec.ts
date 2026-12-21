import { InMemoryCourseTeachingComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-teaching-complementary-activities-data-repository';
import { makeCourseTeachingComplementaryActivitiesData } from 'test/factories/make-course-teaching-complementary-activities-data';
import { InMemoryCourseExtensionComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-extension-complementary-activities-data-repository';
import { makeCourseExtensionComplementaryActivitiesData } from 'test/factories/make-course-extension-complementary-activities-data';
import { InMemoryCourseSearchComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-search-complementary-activities-data-repository';
import { makeCourseSearchComplementaryActivitiesData } from 'test/factories/make-course-search-complementary-activities-data';
import { InMemoryCourseExtensionActivitiesDataRepository } from 'test/repositories/in-memory-course-extension-activities-data-repository';
import { makeCourseExtensionActivitiesData } from 'test/factories/make-course-extension-activities-data copy';
import { GetCourseActivitiesIndicatorsUseCase } from './get-course-activities-indicators';

let courseTeachingComplementaryActivitiesDataRepository: InMemoryCourseTeachingComplementaryActivitiesDataRepository;
let courseExtensionComplementaryActivitiesDataRepository: InMemoryCourseExtensionComplementaryActivitiesDataRepository;
let courseSearchComplementaryActivitiesDataRepository: InMemoryCourseSearchComplementaryActivitiesDataRepository;
let courseExtensionActivitiesDataRepository: InMemoryCourseExtensionActivitiesDataRepository;
let sut: GetCourseActivitiesIndicatorsUseCase;

describe('Get Course Activities Indicators', () => {
  beforeEach(() => {
    courseTeachingComplementaryActivitiesDataRepository = new InMemoryCourseTeachingComplementaryActivitiesDataRepository();
    courseExtensionComplementaryActivitiesDataRepository = new InMemoryCourseExtensionComplementaryActivitiesDataRepository();
    courseSearchComplementaryActivitiesDataRepository = new InMemoryCourseSearchComplementaryActivitiesDataRepository();
    courseExtensionActivitiesDataRepository = new InMemoryCourseExtensionActivitiesDataRepository();

    sut = new GetCourseActivitiesIndicatorsUseCase(
      courseTeachingComplementaryActivitiesDataRepository,
      courseExtensionComplementaryActivitiesDataRepository,
      courseSearchComplementaryActivitiesDataRepository,
      courseExtensionActivitiesDataRepository,
    );
  });

  it('COV-07 should return the data of each indicator source for the course filtered by year', async () => {
    const courseTeachingComplementaryActivitiesData2024 = makeCourseTeachingComplementaryActivitiesData({ courseId: 'course-1', year: 2024 });
    courseTeachingComplementaryActivitiesDataRepository.courseTeachingComplementaryActivitiesData.push(
      courseTeachingComplementaryActivitiesData2024,
      makeCourseTeachingComplementaryActivitiesData({ courseId: 'course-1', year: 2025 }),
    );
    const courseExtensionComplementaryActivitiesData2024 = makeCourseExtensionComplementaryActivitiesData({ courseId: 'course-1', year: 2024 });
    courseExtensionComplementaryActivitiesDataRepository.courseExtensionComplementaryActivitiesData.push(
      courseExtensionComplementaryActivitiesData2024,
      makeCourseExtensionComplementaryActivitiesData({ courseId: 'course-1', year: 2025 }),
    );
    const courseSearchComplementaryActivitiesData2024 = makeCourseSearchComplementaryActivitiesData({ courseId: 'course-1', year: 2024 });
    courseSearchComplementaryActivitiesDataRepository.courseSearchComplementaryActivitiesData.push(
      courseSearchComplementaryActivitiesData2024,
      makeCourseSearchComplementaryActivitiesData({ courseId: 'course-1', year: 2025 }),
    );
    const courseExtensionActivitiesData2024 = makeCourseExtensionActivitiesData({ courseId: 'course-1', year: 2024 });
    courseExtensionActivitiesDataRepository.courseExtensionActivitiesData.push(
      courseExtensionActivitiesData2024,
      makeCourseExtensionActivitiesData({ courseId: 'course-1', year: 2025 }),
    );

    const result = await sut.execute({
      courseId: 'course-1',
      filters: { year: 2024 },
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseTeachingComplementaryActivitiesData: [courseTeachingComplementaryActivitiesData2024],
      courseExtensionComplementaryActivitiesData: [courseExtensionComplementaryActivitiesData2024],
      courseSearchComplementaryActivitiesData: [courseSearchComplementaryActivitiesData2024],
      courseExtensionActivitiesData: [courseExtensionActivitiesData2024],
    });
  });

  it('COV-07 should return empty lists when the course has no data', async () => {
    const result = await sut.execute({ courseId: 'course-1' });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseTeachingComplementaryActivitiesData: [],
      courseExtensionComplementaryActivitiesData: [],
      courseSearchComplementaryActivitiesData: [],
      courseExtensionActivitiesData: [],
    });
  });
});
