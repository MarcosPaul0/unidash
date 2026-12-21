import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeCourse } from 'test/factories/make-course';
import { makeTeacher } from 'test/factories/make-teacher';

function makeEntity() {
  return makeTeacherCourse();
}

describe('TeacherCourse entity', () => {
  it('COV-11 should expose the value set in teacherRole', () => {
    const entity = makeEntity();
    const valueA = 'internshipManagerTeacher';
    const valueB = 'courseManagerTeacher';

    entity.teacherRole = valueA;
    expect(entity.teacherRole).toEqual(valueA);

    entity.teacherRole = valueB;
    expect(entity.teacherRole).toEqual(valueB);
    entity.teacherRole = undefined as unknown as typeof valueB;
    expect(entity.teacherRole).toEqual(valueB);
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

  it('COV-11 should expose the value set in course', () => {
    const entity = makeEntity();
    const valueA = makeCourse();
    const valueB = makeCourse();

    entity.course = valueA;
    expect(entity.course).toBe(valueA);

    entity.course = valueB;
    expect(entity.course).toBe(valueB);
    entity.course = undefined as unknown as typeof valueB;
    expect(entity.course).toBe(valueB);
  });
});
