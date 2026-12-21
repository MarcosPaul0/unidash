import { makeTeacher } from 'test/factories/make-teacher';

function makeEntity() {
  return makeTeacher();
}

describe('Teacher entity', () => {
  it('COV-17 should store false in isActive', () => {
    const entity = makeEntity();

    entity.isActive = true;
    expect(entity.isActive).toBe(true);

    entity.isActive = false;
    expect(entity.isActive).toBe(false);
  });
});
