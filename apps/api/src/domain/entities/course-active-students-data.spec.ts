import { makeCourseActiveStudentsData } from 'test/factories/make-course-active-students-data';

function makeEntity() {
  return makeCourseActiveStudentsData();
}

describe('CourseActiveStudentsData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });
});
