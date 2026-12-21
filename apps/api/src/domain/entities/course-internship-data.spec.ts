import { makeCourseInternshipData } from 'test/factories/make-course-internship-data';

function makeEntity() {
  return makeCourseInternshipData();
}

describe('CourseInternshipData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in conclusionTimeInDays', () => {
    const entity = makeEntity();

    entity.conclusionTimeInDays = 5;
    expect(entity.conclusionTimeInDays).toBe(5);

    entity.conclusionTimeInDays = 0;
    expect(entity.conclusionTimeInDays).toBe(0);
  });
});
