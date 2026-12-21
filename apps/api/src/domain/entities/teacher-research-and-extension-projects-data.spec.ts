import { makeTeacher } from 'test/factories/make-teacher';
import { makeTeacherResearchAndExtensionProjectsData } from 'test/factories/make-teacher-research-and-extension-projects-data';

function makeEntity() {
  return makeTeacherResearchAndExtensionProjectsData();
}

describe('TeacherResearchAndExtensionProjectsData entity', () => {
  it('COV-17 should store 0 in extensionProjects', () => {
    const entity = makeEntity();

    entity.extensionProjects = 5;
    expect(entity.extensionProjects).toBe(5);

    entity.extensionProjects = 0;
    expect(entity.extensionProjects).toBe(0);
  });

  it('COV-17 should store 0 in researchProjects', () => {
    const entity = makeEntity();

    entity.researchProjects = 5;
    expect(entity.researchProjects).toBe(5);

    entity.researchProjects = 0;
    expect(entity.researchProjects).toBe(0);
  });

  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-11 should expose the value set in teacherId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.teacherId = valueA;
    expect(entity.teacherId).toEqual(valueA);

    entity.teacherId = valueB;
    expect(entity.teacherId).toEqual(valueB);
    entity.teacherId = undefined as unknown as typeof valueB;
    expect(entity.teacherId).toEqual(valueB);
  });

  it('COV-11 should expose the value set in teacher', () => {
    const entity = makeEntity();
    const valueA = makeTeacher();
    const valueB = makeTeacher();

    entity.teacher = valueA;
    expect(entity.teacher).toBe(valueA);

    entity.teacher = valueB;
    expect(entity.teacher).toBe(valueB);
    entity.teacher = undefined as unknown as typeof valueB;
    expect(entity.teacher).toBe(valueB);
  });

  it('COV-11 should expose the value set in semester', () => {
    const entity = makeEntity();
    const valueA = 'first';
    const valueB = 'second';

    entity.semester = valueA;
    expect(entity.semester).toEqual(valueA);

    entity.semester = valueB;
    expect(entity.semester).toEqual(valueB);
    entity.semester = undefined as unknown as typeof valueB;
    expect(entity.semester).toEqual(valueB);
  });
});
