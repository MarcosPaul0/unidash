import { makeCity } from 'test/factories/make-city';
import { makeTeacher } from 'test/factories/make-teacher';
import { makeCourseInternshipData } from 'test/factories/make-course-internship-data';

function makeEntity() {
  return makeCourseInternshipData();
}

describe('CourseInternshipData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in conclusionTimeInDays', () => {
    const entity = makeEntity();

    entity.conclusionTimeInDays = 5;
    expect(entity.conclusionTimeInDays).toBe(5);

    entity.conclusionTimeInDays = 0;
    expect(entity.conclusionTimeInDays).toBe(0);
  });

  it('COV-11 should expose the value set in courseId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.courseId = valueA;
    expect(entity.courseId).toEqual(valueA);

    entity.courseId = valueB;
    expect(entity.courseId).toEqual(valueB);
    entity.courseId = undefined as unknown as typeof valueB;
    expect(entity.courseId).toEqual(valueB);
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

  it('COV-11 should expose the value set in studentMatriculation', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.studentMatriculation = valueA;
    expect(entity.studentMatriculation).toEqual(valueA);

    entity.studentMatriculation = valueB;
    expect(entity.studentMatriculation).toEqual(valueB);
    entity.studentMatriculation = undefined as unknown as typeof valueB;
    expect(entity.studentMatriculation).toEqual(valueB);
  });

  it('COV-11 should expose the value set in enterpriseCnpj', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.enterpriseCnpj = valueA;
    expect(entity.enterpriseCnpj).toEqual(valueA);

    entity.enterpriseCnpj = valueB;
    expect(entity.enterpriseCnpj).toEqual(valueB);
    entity.enterpriseCnpj = undefined as unknown as typeof valueB;
    expect(entity.enterpriseCnpj).toEqual(valueB);
  });

  it('COV-11 should expose the value set in employmentType', () => {
    const entity = makeEntity();
    const valueA = 'employmentContract';
    const valueB = 'independentContractor';

    entity.employmentType = valueA;
    expect(entity.employmentType).toEqual(valueA);

    entity.employmentType = valueB;
    expect(entity.employmentType).toEqual(valueB);
    entity.employmentType = undefined as unknown as typeof valueB;
    expect(entity.employmentType).toEqual(valueB);
  });

  it('COV-11 should expose the value set in role', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.role = valueA;
    expect(entity.role).toEqual(valueA);

    entity.role = valueB;
    expect(entity.role).toEqual(valueB);
    entity.role = undefined as unknown as typeof valueB;
    expect(entity.role).toEqual(valueB);
  });

  it('COV-11 should expose the value set in cityId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.cityId = valueA;
    expect(entity.cityId).toEqual(valueA);

    entity.cityId = valueB;
    expect(entity.cityId).toEqual(valueB);
    entity.cityId = undefined as unknown as typeof valueB;
    expect(entity.cityId).toEqual(valueB);
  });

  it('COV-11 should expose the value set in city', () => {
    const entity = makeEntity();
    const valueA = makeCity();
    const valueB = makeCity();

    entity.city = valueA;
    expect(entity.city).toBe(valueA);

    entity.city = valueB;
    expect(entity.city).toBe(valueB);
    entity.city = undefined as unknown as typeof valueB;
    expect(entity.city).toBe(valueB);
  });

  it('COV-11 should expose the value set in advisorId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.advisorId = valueA;
    expect(entity.advisorId).toEqual(valueA);

    entity.advisorId = valueB;
    expect(entity.advisorId).toEqual(valueB);
    entity.advisorId = undefined as unknown as typeof valueB;
    expect(entity.advisorId).toEqual(valueB);
  });

  it('COV-11 should expose the value set in advisor', () => {
    const entity = makeEntity();
    const valueA = makeTeacher();
    const valueB = makeTeacher();

    entity.advisor = valueA;
    expect(entity.advisor).toBe(valueA);

    entity.advisor = valueB;
    expect(entity.advisor).toBe(valueB);
    entity.advisor = undefined as unknown as typeof valueB;
    expect(entity.advisor).toBe(valueB);
  });
});
