import type { CourseActiveStudentsData } from '@/domain/entities/course-active-students-data';

/** O registro do semestre mais recente. */
export function latestActiveStudents(records: CourseActiveStudentsData[]) {
  const order = ({ year, semester }: CourseActiveStudentsData) =>
    year * 2 + (semester === 'second' ? 1 : 0);

  return [...records].sort((a, b) => order(b) - order(a)).at(0) ?? null;
}
