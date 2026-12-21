import { InMemoryTeacherTechnicalScientificProductionsDataRepository } from 'test/repositories/in-memory-teacher-technical-scientific-productions-data-repository';
import { makeTeacherTechnicalScientificProductionsData } from 'test/factories/make-teacher-technical-scientific-productions-data';
import { InMemoryTeacherResearchAndExtensionProjectsDataRepository } from 'test/repositories/in-memory-teacher-research-and-extension-projects-data-repository';
import { makeTeacherResearchAndExtensionProjectsData } from 'test/factories/make-teacher-research-and-extension-projects-data';
import { GetCourseTeachersProductionsIndicatorsUseCase } from './get-course-teachers-productions-indicators';

let teacherTechnicalScientificProductionsDataRepository: InMemoryTeacherTechnicalScientificProductionsDataRepository;
let teacherResearchAndExtensionProjectsDataRepository: InMemoryTeacherResearchAndExtensionProjectsDataRepository;
let sut: GetCourseTeachersProductionsIndicatorsUseCase;

describe('Get Course Teachers Productions Indicators', () => {
  beforeEach(() => {
    teacherTechnicalScientificProductionsDataRepository = new InMemoryTeacherTechnicalScientificProductionsDataRepository();
    teacherResearchAndExtensionProjectsDataRepository = new InMemoryTeacherResearchAndExtensionProjectsDataRepository();

    sut = new GetCourseTeachersProductionsIndicatorsUseCase(
      teacherTechnicalScientificProductionsDataRepository,
      teacherResearchAndExtensionProjectsDataRepository,
    );
  });

  it('COV-07 should return the data of each indicator source for the course filtered by year', async () => {
    const teacherTechnicalScientificProductionsData2024 = makeTeacherTechnicalScientificProductionsData({ year: 2024 });
    teacherTechnicalScientificProductionsDataRepository.teacherTechnicalScientificProductionsData.push(
      teacherTechnicalScientificProductionsData2024,
      makeTeacherTechnicalScientificProductionsData({ year: 2025 }),
    );
    const teacherResearchAndExtensionProjectsData2024 = makeTeacherResearchAndExtensionProjectsData({ year: 2024 });
    teacherResearchAndExtensionProjectsDataRepository.teacherResearchAndExtensionProjectsData.push(
      teacherResearchAndExtensionProjectsData2024,
      makeTeacherResearchAndExtensionProjectsData({ year: 2025 }),
    );

    const result = await sut.execute({
      courseId: 'course-1',
      filters: { year: 2024 },
    });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      teacherTechnicalScientificProductionsData: [teacherTechnicalScientificProductionsData2024],
      teacherResearchAndExtensionProjectsData: [teacherResearchAndExtensionProjectsData2024],
    });
  });

  it('COV-07 should return empty lists when the course has no data', async () => {
    const result = await sut.execute({ courseId: 'course-1' });

    expect(result.isRight()).toBe(true);
    expect(result.value).toEqual({
      teacherTechnicalScientificProductionsData: [],
      teacherResearchAndExtensionProjectsData: [],
    });
  });
});
