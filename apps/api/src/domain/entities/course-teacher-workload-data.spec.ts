import { makeCourseTeacherWorkloadData } from 'test/factories/make-course-teacher-workload-data';

function makeEntity() {
  return makeCourseTeacherWorkloadData();
}

describe('CourseTeacherWorkloadData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in workloadInHours', () => {
    const entity = makeEntity();

    entity.workloadInHours = 5;
    expect(entity.workloadInHours).toBe(5);

    entity.workloadInHours = 0;
    expect(entity.workloadInHours).toBe(0);
  });
});
