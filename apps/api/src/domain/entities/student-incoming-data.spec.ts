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
});
