import { makeTeacher } from 'test/factories/make-teacher';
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

  it('COV-11 should expose the value set in teacherId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.teacherId = valueA;
    expect(entity.teacherId).toEqual(valueA);

    entity.teacherId = valueB;
    expect(entity.teacherId).toEqual(valueB);
    entity.teacherId = undefined as unknown as typeof valueB;
    expect(entity.teacherId).toEqual(valueB);
  });

  it('COV-11 should expose the value set in teacher', () => {
    const entity = makeEntity();
    const valueA = makeTeacher();
    const valueB = makeTeacher();

    entity.teacher = valueA;
    expect(entity.teacher).toBe(valueA);

    entity.teacher = valueB;
    expect(entity.teacher).toBe(valueB);
    entity.teacher = undefined as unknown as typeof valueB;
    expect(entity.teacher).toBe(valueB);
  });
});
