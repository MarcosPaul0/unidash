import { makeCourseExtensionComplementaryActivitiesData } from 'test/factories/make-course-extension-complementary-activities-data';

function makeEntity() {
  return makeCourseExtensionComplementaryActivitiesData();
}

describe('CourseExtensionComplementaryActivitiesData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in culturalActivities', () => {
    const entity = makeEntity();

    entity.culturalActivities = 5;
    expect(entity.culturalActivities).toBe(5);

    entity.culturalActivities = 0;
    expect(entity.culturalActivities).toBe(0);
  });

  it('COV-17 should store 0 in sportsCompetitions', () => {
    const entity = makeEntity();

    entity.sportsCompetitions = 5;
    expect(entity.sportsCompetitions).toBe(5);

    entity.sportsCompetitions = 0;
    expect(entity.sportsCompetitions).toBe(0);
  });

  it('COV-17 should store 0 in awardsAtEvents', () => {
    const entity = makeEntity();

    entity.awardsAtEvents = 5;
    expect(entity.awardsAtEvents).toBe(5);

    entity.awardsAtEvents = 0;
    expect(entity.awardsAtEvents).toBe(0);
  });

  it('COV-17 should store 0 in studentRepresentation', () => {
    const entity = makeEntity();

    entity.studentRepresentation = 5;
    expect(entity.studentRepresentation).toBe(5);

    entity.studentRepresentation = 0;
    expect(entity.studentRepresentation).toBe(0);
  });

  it('COV-17 should store 0 in participationInCollegiateBodies', () => {
    const entity = makeEntity();

    entity.participationInCollegiateBodies = 5;
    expect(entity.participationInCollegiateBodies).toBe(5);

    entity.participationInCollegiateBodies = 0;
    expect(entity.participationInCollegiateBodies).toBe(0);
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
