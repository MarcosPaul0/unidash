import { InMemoryCourseCompletionWorkDataRepository } from 'test/repositories/in-memory-course-completion-work-data-repository';
import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import { InMemoryTeacherSupervisedCompletionWorkDataRepository } from 'test/repositories/in-memory-teacher-supervised-completion-work-data-repository';
import { makeTeacherSupervisedCompletionWorkData } from 'test/factories/make-teacher-supervised-completion-work-data';
import { GetCourseCompletionWorkIndicatorsUseCase } from './get-course-completion-work-indicators';

let courseCompletionWorkDataRepository: InMemoryCourseCompletionWorkDataRepository;
let teacherSupervisedCompletionWorkDataRepository: InMemoryTeacherSupervisedCompletionWorkDataRepository;
let sut: GetCourseCompletionWorkIndicatorsUseCase;

describe('Get Course Completion Work Indicators', () => {
  beforeEach(() => {
    courseCompletionWorkDataRepository = new InMemoryCourseCompletionWorkDataRepository();
    teacherSupervisedCompletionWorkDataRepository = new InMemoryTeacherSupervisedCompletionWorkDataRepository();

    sut = new GetCourseCompletionWorkIndicatorsUseCase(
      courseCompletionWorkDataRepository,
      teacherSupervisedCompletionWorkDataRepository,
    );
  });

  it('COV-07 should return the data of each indicator source for the course filtered by year', async () => {
    const courseCompletionWorkData2024 = makeCourseCompletionWorkData({ courseId: 'course-1', year: 2024 });
    courseCompletionWorkDataRepository.courseCompletionWorkData.push(
      courseCompletionWorkData2024,
      makeCourseCompletionWorkData({ courseId: 'course-1', year: 2025 }),
    );
    const teacherSupervisedCompletionWorkData2024 = makeTeacherSupervisedCompletionWorkData({ courseId: 'course-1', year: 2024 });
    teacherSupervisedCompletionWorkDataRepository.teacherSupervisedCompletionWorkData.push(
      teacherSupervisedCompletionWorkData2024,
      makeTeacherSupervisedCompletionWorkData({ courseId: 'course-1', year: 2025 }),
    );

    const result = await sut.execute({
      courseId: 'course-1',
      filters: { year: 2024 },
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseCompletionWorkData: [courseCompletionWorkData2024],
      teacherSupervisedCompletionWorkData: [teacherSupervisedCompletionWorkData2024],
    });
  });

  it('COV-07 should return empty lists when the course has no data', async () => {
    const result = await sut.execute({ courseId: 'course-1' });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      courseCompletionWorkData: [],
      teacherSupervisedCompletionWorkData: [],
    });
  });
});
