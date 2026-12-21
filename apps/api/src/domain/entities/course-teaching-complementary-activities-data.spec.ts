import { makeCourseTeachingComplementaryActivitiesData } from 'test/factories/make-course-teaching-complementary-activities-data';

function makeEntity() {
  return makeCourseTeachingComplementaryActivitiesData();
}

describe('CourseTeachingComplementaryActivitiesData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in subjectMonitoring', () => {
    const entity = makeEntity();

    entity.subjectMonitoring = 5;
    expect(entity.subjectMonitoring).toBe(5);

    entity.subjectMonitoring = 0;
    expect(entity.subjectMonitoring).toBe(0);
  });

  it('COV-17 should store 0 in sponsorshipOfNewStudents', () => {
    const entity = makeEntity();

    entity.sponsorshipOfNewStudents = 5;
    expect(entity.sponsorshipOfNewStudents).toBe(5);

    entity.sponsorshipOfNewStudents = 0;
    expect(entity.sponsorshipOfNewStudents).toBe(0);
  });

  it('COV-17 should store 0 in providingTraining', () => {
    const entity = makeEntity();

    entity.providingTraining = 5;
    expect(entity.providingTraining).toBe(5);

    entity.providingTraining = 0;
    expect(entity.providingTraining).toBe(0);
  });

  it('COV-17 should store 0 in coursesInTheArea', () => {
    const entity = makeEntity();

    entity.coursesInTheArea = 5;
    expect(entity.coursesInTheArea).toBe(5);

    entity.coursesInTheArea = 0;
    expect(entity.coursesInTheArea).toBe(0);
  });

  it('COV-17 should store 0 in coursesOutsideTheArea', () => {
    const entity = makeEntity();

    entity.coursesOutsideTheArea = 5;
    expect(entity.coursesOutsideTheArea).toBe(5);

    entity.coursesOutsideTheArea = 0;
    expect(entity.coursesOutsideTheArea).toBe(0);
  });

  it('COV-17 should store 0 in electivesDisciplines', () => {
    const entity = makeEntity();

    entity.electivesDisciplines = 5;
    expect(entity.electivesDisciplines).toBe(5);

    entity.electivesDisciplines = 0;
    expect(entity.electivesDisciplines).toBe(0);
  });

  it('COV-17 should store 0 in complementaryCoursesInTheArea', () => {
    const entity = makeEntity();

    entity.complementaryCoursesInTheArea = 5;
    expect(entity.complementaryCoursesInTheArea).toBe(5);

    entity.complementaryCoursesInTheArea = 0;
    expect(entity.complementaryCoursesInTheArea).toBe(0);
  });

  it('COV-17 should store 0 in preparationForTest', () => {
    const entity = makeEntity();

    entity.preparationForTest = 5;
    expect(entity.preparationForTest).toBe(5);

    entity.preparationForTest = 0;
    expect(entity.preparationForTest).toBe(0);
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
