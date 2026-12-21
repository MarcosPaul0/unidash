import { makeCourseCoordinationData } from 'test/factories/make-course-coordination-data';

function makeEntity() {
  return makeCourseCoordinationData();
}

describe('CourseCoordinationData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in servicesRequestsBySystem', () => {
    const entity = makeEntity();

    entity.servicesRequestsBySystem = 5;
    expect(entity.servicesRequestsBySystem).toBe(5);

    entity.servicesRequestsBySystem = 0;
    expect(entity.servicesRequestsBySystem).toBe(0);
  });

  it('COV-17 should store 0 in servicesRequestsByEmail', () => {
    const entity = makeEntity();

    entity.servicesRequestsByEmail = 5;
    expect(entity.servicesRequestsByEmail).toBe(5);

    entity.servicesRequestsByEmail = 0;
    expect(entity.servicesRequestsByEmail).toBe(0);
  });

  it('COV-17 should store 0 in resolutionActions', () => {
    const entity = makeEntity();

    entity.resolutionActions = 5;
    expect(entity.resolutionActions).toBe(5);

    entity.resolutionActions = 0;
    expect(entity.resolutionActions).toBe(0);
  });

  it('COV-17 should store 0 in administrativeDecisionActions', () => {
    const entity = makeEntity();

    entity.administrativeDecisionActions = 5;
    expect(entity.administrativeDecisionActions).toBe(5);

    entity.administrativeDecisionActions = 0;
    expect(entity.administrativeDecisionActions).toBe(0);
  });

  it('COV-17 should store 0 in meetingsByBoardOfDirectors', () => {
    const entity = makeEntity();

    entity.meetingsByBoardOfDirectors = 5;
    expect(entity.meetingsByBoardOfDirectors).toBe(5);

    entity.meetingsByBoardOfDirectors = 0;
    expect(entity.meetingsByBoardOfDirectors).toBe(0);
  });

  it('COV-17 should store 0 in meetingsByUndergraduateChamber', () => {
    const entity = makeEntity();

    entity.meetingsByUndergraduateChamber = 5;
    expect(entity.meetingsByUndergraduateChamber).toBe(5);

    entity.meetingsByUndergraduateChamber = 0;
    expect(entity.meetingsByUndergraduateChamber).toBe(0);
  });

  it('COV-17 should store 0 in meetingsByCourseCouncil', () => {
    const entity = makeEntity();

    entity.meetingsByCourseCouncil = 5;
    expect(entity.meetingsByCourseCouncil).toBe(5);

    entity.meetingsByCourseCouncil = 0;
    expect(entity.meetingsByCourseCouncil).toBe(0);
  });

  it('COV-17 should store 0 in meetingsByNde', () => {
    const entity = makeEntity();

    entity.meetingsByNde = 5;
    expect(entity.meetingsByNde).toBe(5);

    entity.meetingsByNde = 0;
    expect(entity.meetingsByNde).toBe(0);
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

  it('COV-11 should expose the value set in academicActionPlans', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.academicActionPlans = valueA;
    expect(entity.academicActionPlans).toEqual(valueA);

    entity.academicActionPlans = valueB;
    expect(entity.academicActionPlans).toEqual(valueB);
    entity.academicActionPlans = undefined as unknown as typeof valueB;
    expect(entity.academicActionPlans).toEqual(valueB);
  });

  it('COV-11 should expose the value set in administrativeActionPlans', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.administrativeActionPlans = valueA;
    expect(entity.administrativeActionPlans).toEqual(valueA);

    entity.administrativeActionPlans = valueB;
    expect(entity.administrativeActionPlans).toEqual(valueB);
    entity.administrativeActionPlans = undefined as unknown as typeof valueB;
    expect(entity.administrativeActionPlans).toEqual(valueB);
  });
});
