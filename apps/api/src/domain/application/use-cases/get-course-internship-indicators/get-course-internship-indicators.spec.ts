import { InMemoryCourseInternshipDataRepository } from 'test/repositories/in-memory-course-internship-data-repository copy';
import { makeCourseInternshipData } from 'test/factories/make-course-internship-data';
import { GetCourseInternshipIndicatorsUseCase } from './get-course-internship-indicators';

let courseInternshipDataRepository: InMemoryCourseInternshipDataRepository;
let sut: GetCourseInternshipIndicatorsUseCase;

describe('Get Course Internship Indicators', () => {
  beforeEach(() => {
    courseInternshipDataRepository = new InMemoryCourseInternshipDataRepository();

    sut = new GetCourseInternshipIndicatorsUseCase(
      courseInternshipDataRepository,
    );
  });

  it('COV-07 should return the data of each indicator source for the course filtered by year', async () => {
    const courseInternshipData2024 = makeCourseInternshipData({ courseId: 'course-1', year: 2024 });
    courseInternshipDataRepository.courseInternshipData.push(
      courseInternshipData2024,
      makeCourseInternshipData({ courseId: 'course-1', year: 2025 }),
    );

    const result = await sut.execute({
      courseId: 'course-1',
      filters: { year: 2024 },
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseInternshipData: [courseInternshipData2024],
    });
  });

  it('COV-07 should return empty lists when the course has no data', async () => {
    const result = await sut.execute({ courseId: 'course-1' });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseInternshipData: [],
    });
  });
});
