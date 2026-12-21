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
});
