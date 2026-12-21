import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';

function makeEntity() {
  return makeCourseCompletionWorkData();
}

describe('CourseCompletionWorkData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in enrollments', () => {
    const entity = makeEntity();

    entity.enrollments = 5;
    expect(entity.enrollments).toBe(5);

    entity.enrollments = 0;
    expect(entity.enrollments).toBe(0);
  });

  it('COV-17 should store 0 in defenses', () => {
    const entity = makeEntity();

    entity.defenses = 5;
    expect(entity.defenses).toBe(5);

    entity.defenses = 0;
    expect(entity.defenses).toBe(0);
  });

  it('COV-17 should store 0 in abandonments', () => {
    const entity = makeEntity();

    entity.abandonments = 5;
    expect(entity.abandonments).toBe(5);

    entity.abandonments = 0;
    expect(entity.abandonments).toBe(0);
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
