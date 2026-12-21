import { makeCourseStudentsData } from 'test/factories/make-course-students-data';

function makeEntity() {
  return makeCourseStudentsData();
}

describe('CourseStudentsData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in entrants', () => {
    const entity = makeEntity();

    entity.entrants = 5;
    expect(entity.entrants).toBe(5);

    entity.entrants = 0;
    expect(entity.entrants).toBe(0);
  });

  it('COV-17 should store 0 in vacancies', () => {
    const entity = makeEntity();

    entity.vacancies = 5;
    expect(entity.vacancies).toBe(5);

    entity.vacancies = 0;
    expect(entity.vacancies).toBe(0);
  });

  it('COV-17 should store 0 in subscribers', () => {
    const entity = makeEntity();

    entity.subscribers = 5;
    expect(entity.subscribers).toBe(5);

    entity.subscribers = 0;
    expect(entity.subscribers).toBe(0);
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
