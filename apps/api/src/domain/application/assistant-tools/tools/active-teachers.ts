import type { TeacherCoursesRepository } from '../../repositories/teacher-courses-repository';

/** Ids dos docentes ativos do curso. */
export async function findActiveTeacherIds(
  repository: TeacherCoursesRepository,
  courseId: string,
) {
  const { teacherCourses } = await repository.findAllByCourseId(courseId);

  return new Set(
    teacherCourses
      .filter(({ teacher }) => teacher.isActive)
      .map(({ teacherId }) => teacherId),
  );
}
