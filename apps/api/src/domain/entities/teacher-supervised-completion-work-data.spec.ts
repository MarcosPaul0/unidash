import { makeTeacherSupervisedCompletionWorkData } from 'test/factories/make-teacher-supervised-completion-work-data';

function makeEntity() {
  return makeTeacherSupervisedCompletionWorkData();
}

describe('TeacherSupervisedCompletionWorkData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in approved', () => {
    const entity = makeEntity();

    entity.approved = 5;
    expect(entity.approved).toBe(5);

    entity.approved = 0;
    expect(entity.approved).toBe(0);
  });

  it('COV-17 should store 0 in failed', () => {
    const entity = makeEntity();

    entity.failed = 5;
    expect(entity.failed).toBe(5);

    entity.failed = 0;
    expect(entity.failed).toBe(0);
  });
});
