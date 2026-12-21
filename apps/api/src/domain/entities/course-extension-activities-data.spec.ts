import { makeCourseExtensionActivitiesData } from 'test/factories/make-course-extension-activities-data copy';

function makeEntity() {
  return makeCourseExtensionActivitiesData();
}

describe('CourseExtensionActivitiesData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in specialProjects', () => {
    const entity = makeEntity();

    entity.specialProjects = 5;
    expect(entity.specialProjects).toBe(5);

    entity.specialProjects = 0;
    expect(entity.specialProjects).toBe(0);
  });

  it('COV-17 should store 0 in participationInCompetitions', () => {
    const entity = makeEntity();

    entity.participationInCompetitions = 5;
    expect(entity.participationInCompetitions).toBe(5);

    entity.participationInCompetitions = 0;
    expect(entity.participationInCompetitions).toBe(0);
  });

  it('COV-17 should store 0 in entrepreneurshipAndInnovation', () => {
    const entity = makeEntity();

    entity.entrepreneurshipAndInnovation = 5;
    expect(entity.entrepreneurshipAndInnovation).toBe(5);

    entity.entrepreneurshipAndInnovation = 0;
    expect(entity.entrepreneurshipAndInnovation).toBe(0);
  });

  it('COV-17 should store 0 in eventOrganization', () => {
    const entity = makeEntity();

    entity.eventOrganization = 5;
    expect(entity.eventOrganization).toBe(5);

    entity.eventOrganization = 0;
    expect(entity.eventOrganization).toBe(0);
  });

  it('COV-17 should store 0 in externalInternship', () => {
    const entity = makeEntity();

    entity.externalInternship = 5;
    expect(entity.externalInternship).toBe(5);

    entity.externalInternship = 0;
    expect(entity.externalInternship).toBe(0);
  });

  it('COV-17 should store 0 in cultureAndExtensionProjects', () => {
    const entity = makeEntity();

    entity.cultureAndExtensionProjects = 5;
    expect(entity.cultureAndExtensionProjects).toBe(5);

    entity.cultureAndExtensionProjects = 0;
    expect(entity.cultureAndExtensionProjects).toBe(0);
  });

  it('COV-17 should store 0 in semiannualProjects', () => {
    const entity = makeEntity();

    entity.semiannualProjects = 5;
    expect(entity.semiannualProjects).toBe(5);

    entity.semiannualProjects = 0;
    expect(entity.semiannualProjects).toBe(0);
  });

  it('COV-17 should store 0 in workNonGovernmentalOrganization', () => {
    const entity = makeEntity();

    entity.workNonGovernmentalOrganization = 5;
    expect(entity.workNonGovernmentalOrganization).toBe(5);

    entity.workNonGovernmentalOrganization = 0;
    expect(entity.workNonGovernmentalOrganization).toBe(0);
  });

  it('COV-17 should store 0 in juniorCompanies', () => {
    const entity = makeEntity();

    entity.juniorCompanies = 5;
    expect(entity.juniorCompanies).toBe(5);

    entity.juniorCompanies = 0;
    expect(entity.juniorCompanies).toBe(0);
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
