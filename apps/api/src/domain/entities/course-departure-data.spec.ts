import { makeCourseDepartureData } from 'test/factories/make-course-departure-data';

function makeEntity() {
  return makeCourseDepartureData();
}

describe('CourseDepartureData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in completed', () => {
    const entity = makeEntity();

    entity.completed = 5;
    expect(entity.completed).toBe(5);

    entity.completed = 0;
    expect(entity.completed).toBe(0);
  });

  it('COV-17 should store 0 in maximumDuration', () => {
    const entity = makeEntity();

    entity.maximumDuration = 5;
    expect(entity.maximumDuration).toBe(5);

    entity.maximumDuration = 0;
    expect(entity.maximumDuration).toBe(0);
  });

  it('COV-17 should store 0 in dropouts', () => {
    const entity = makeEntity();

    entity.dropouts = 5;
    expect(entity.dropouts).toBe(5);

    entity.dropouts = 0;
    expect(entity.dropouts).toBe(0);
  });

  it('COV-17 should store 0 in transfers', () => {
    const entity = makeEntity();

    entity.transfers = 5;
    expect(entity.transfers).toBe(5);

    entity.transfers = 0;
    expect(entity.transfers).toBe(0);
  });

  it('COV-17 should store 0 in withdrawals', () => {
    const entity = makeEntity();

    entity.withdrawals = 5;
    expect(entity.withdrawals).toBe(5);

    entity.withdrawals = 0;
    expect(entity.withdrawals).toBe(0);
  });

  it('COV-17 should store 0 in removals', () => {
    const entity = makeEntity();

    entity.removals = 5;
    expect(entity.removals).toBe(5);

    entity.removals = 0;
    expect(entity.removals).toBe(0);
  });

  it('COV-17 should store 0 in newExams', () => {
    const entity = makeEntity();

    entity.newExams = 5;
    expect(entity.newExams).toBe(5);

    entity.newExams = 0;
    expect(entity.newExams).toBe(0);
  });

  it('COV-17 should store 0 in deaths', () => {
    const entity = makeEntity();

    entity.deaths = 5;
    expect(entity.deaths).toBe(5);

    entity.deaths = 0;
    expect(entity.deaths).toBe(0);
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
