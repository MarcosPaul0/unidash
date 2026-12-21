import { makeCity } from 'test/factories/make-city';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';

function makeEntity() {
  return makeStudentIncomingData();
}

describe('StudentIncomingData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store false in nocturnalPreference', () => {
    const entity = makeEntity();

    entity.nocturnalPreference = true;
    expect(entity.nocturnalPreference).toBe(true);

    entity.nocturnalPreference = false;
    expect(entity.nocturnalPreference).toBe(false);
  });

  it('COV-17 should store false in knowRelatedCourseDifference', () => {
    const entity = makeEntity();

    entity.knowRelatedCourseDifference = true;
    expect(entity.knowRelatedCourseDifference).toBe(true);

    entity.knowRelatedCourseDifference = false;
    expect(entity.knowRelatedCourseDifference).toBe(false);
  });

  it('COV-17 should store false in readPedagogicalProject', () => {
    const entity = makeEntity();

    entity.readPedagogicalProject = true;
    expect(entity.readPedagogicalProject).toBe(true);

    entity.readPedagogicalProject = false;
    expect(entity.readPedagogicalProject).toBe(false);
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

  it('COV-11 should expose the value set in studentId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.studentId = valueA;
    expect(entity.studentId).toEqual(valueA);

    entity.studentId = valueB;
    expect(entity.studentId).toEqual(valueB);
    entity.studentId = undefined as unknown as typeof valueB;
    expect(entity.studentId).toEqual(valueB);
  });

  it('COV-11 should expose the value set in workExpectation', () => {
    const entity = makeEntity();
    const valueA = 'employmentContract';
    const valueB = 'independentContractor';

    entity.workExpectation = valueA;
    expect(entity.workExpectation).toEqual(valueA);

    entity.workExpectation = valueB;
    expect(entity.workExpectation).toEqual(valueB);
    entity.workExpectation = undefined as unknown as typeof valueB;
    expect(entity.workExpectation).toEqual(valueB);
  });

  it('COV-11 should expose the value set in currentEducation', () => {
    const entity = makeEntity();
    const valueA = 'technicalInField';
    const valueB = 'technicalOutField';

    entity.currentEducation = valueA;
    expect(entity.currentEducation).toEqual(valueA);

    entity.currentEducation = valueB;
    expect(entity.currentEducation).toEqual(valueB);
    entity.currentEducation = undefined as unknown as typeof valueB;
    expect(entity.currentEducation).toEqual(valueB);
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

  it('COV-11 should expose the value set in studentAssetData', () => {
    const entity = makeEntity();
    const valueA = [];
    const valueB = [];

    entity.studentAssetData = valueA;
    expect(entity.studentAssetData).toBe(valueA);

    entity.studentAssetData = valueB;
    expect(entity.studentAssetData).toBe(valueB);
    entity.studentAssetData = undefined as unknown as typeof valueB;
    expect(entity.studentAssetData).toBe(valueB);
  });

  it('COV-11 should expose the value set in studentTechnologyData', () => {
    const entity = makeEntity();
    const valueA = [];
    const valueB = [];

    entity.studentTechnologyData = valueA;
    expect(entity.studentTechnologyData).toBe(valueA);

    entity.studentTechnologyData = valueB;
    expect(entity.studentTechnologyData).toBe(valueB);
    entity.studentTechnologyData = undefined as unknown as typeof valueB;
    expect(entity.studentTechnologyData).toBe(valueB);
  });
});
