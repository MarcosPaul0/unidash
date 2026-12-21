import { makeCourseRegistrationLockData } from 'test/factories/make-course-registration-lock-data';

function makeEntity() {
  return makeCourseRegistrationLockData();
}

describe('CourseRegistrationLockData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in difficultyInDiscipline', () => {
    const entity = makeEntity();

    entity.difficultyInDiscipline = 5;
    expect(entity.difficultyInDiscipline).toBe(5);

    entity.difficultyInDiscipline = 0;
    expect(entity.difficultyInDiscipline).toBe(0);
  });

  it('COV-17 should store 0 in workload', () => {
    const entity = makeEntity();

    entity.workload = 5;
    expect(entity.workload).toBe(5);

    entity.workload = 0;
    expect(entity.workload).toBe(0);
  });

  it('COV-17 should store 0 in teacherMethodology', () => {
    const entity = makeEntity();

    entity.teacherMethodology = 5;
    expect(entity.teacherMethodology).toBe(5);

    entity.teacherMethodology = 0;
    expect(entity.teacherMethodology).toBe(0);
  });

  it('COV-17 should store 0 in incompatibilityWithWork', () => {
    const entity = makeEntity();

    entity.incompatibilityWithWork = 5;
    expect(entity.incompatibilityWithWork).toBe(5);

    entity.incompatibilityWithWork = 0;
    expect(entity.incompatibilityWithWork).toBe(0);
  });

  it('COV-17 should store 0 in lossOfInterest', () => {
    const entity = makeEntity();

    entity.lossOfInterest = 5;
    expect(entity.lossOfInterest).toBe(5);

    entity.lossOfInterest = 0;
    expect(entity.lossOfInterest).toBe(0);
  });

  it('COV-17 should store 0 in other', () => {
    const entity = makeEntity();

    entity.other = 5;
    expect(entity.other).toBe(5);

    entity.other = 0;
    expect(entity.other).toBe(0);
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
});
