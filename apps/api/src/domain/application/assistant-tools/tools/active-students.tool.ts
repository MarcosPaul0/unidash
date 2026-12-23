import { Injectable } from '@nestjs/common';
import type { CourseActiveStudentsData } from '@/domain/entities/course-active-students-data';
import { CourseActiveStudentsDataRepository } from '../../repositories/course-active-students-data-repository';
import { TeacherCoursesRepository } from '../../repositories/teacher-courses-repository';
import type { FieldValue, ToolRequest, ToolResult } from '../assistant-tool';
import { findActiveTeacherIds } from './active-teachers';
import { CategoryTool } from './category-tool';
import { ratio } from './fields';

interface Sources {
  all: CourseActiveStudentsData[];
  used: CourseActiveStudentsData[];
}

@Injectable()
export class ActiveStudentsTool extends CategoryTool<CourseActiveStudentsData> {
  readonly name = 'get_active_students';
  readonly description =
    'Active (enrolled) students counted in each semester, split by the year they entered the course (ingress year). The filters apply to the semester of the count, not to the year of entry.';
  protected readonly category =
    'active_students (alunos ativos). Each record is a snapshot; the newest one is the current situation';
  protected readonly label = 'Alunos ativos';

  constructor(
    private repository: CourseActiveStudentsDataRepository,
    private teacherCoursesRepository: TeacherCoursesRepository,
  ) {
    super();
  }

  protected load(courseId: string) {
    return this.repository.findForIndicators(courseId);
  }

  protected pickFrom(records: CourseActiveStudentsData[]) {
    return [latestActiveStudents(records)!];
  }

  protected valuesOf([record]: CourseActiveStudentsData[]): FieldValue[] {
    return [
      {
        name: 'totalActiveStudents_alunosAtivos',
        label: 'Alunos ativos',
        value: record.total,
      },
      ...[...record.activeStudentsByIngress]
        .sort((a, b) => b.ingressYear - a.ingressYear)
        .map(({ ingressYear, numberOfStudents }) => ({
          name: String(ingressYear),
          group: 'activeStudentsByIngressYear',
          subjectYear: ingressYear,
          label: `Ingressaram em ${ingressYear}`,
          value: numberOfStudents,
        })),
    ];
  }

  protected async complete(
    result: ToolResult,
    { all, used }: Sources,
    { courseId }: ToolRequest,
  ): Promise<ToolResult> {
    const latest = latestActiveStudents(all);

    // Os docentes são os de hoje: só combinam com a contagem mais recente.
    if (!latest || !used.includes(latest)) {
      return result;
    }

    const [mostRecent, ...older] = result.records;
    const { size: activeTeachers } = await findActiveTeacherIds(
      this.teacherCoursesRepository,
      courseId,
    );

    return {
      ...result,
      records: [{ ...mostRecent, snapshot: 'most recent' }, ...older],
      periodValues:
        activeTeachers > 0
          ? [
              {
                period: `students of ${latest.year}, teachers active today`,
                periodLabel: `${latest.year}, com os docentes de hoje`,
                values: [
                  {
                    name: 'activeTeachersToday_docentesAtivos',
                    label: 'Docentes ativos hoje',
                    value: activeTeachers,
                  },
                  {
                    name: 'activeStudentsPerActiveTeacher',
                    label: 'Alunos ativos por docente ativo',
                    value: ratio(latest.total, activeTeachers),
                  },
                ],
              },
            ]
          : [],
    };
  }
}

/** O registro do semestre mais recente. */
export function latestActiveStudents(records: CourseActiveStudentsData[]) {
  const order = ({ year, semester }: CourseActiveStudentsData) =>
    year * 2 + (semester === 'second' ? 1 : 0);

  return [...records].sort((a, b) => order(b) - order(a)).at(0) ?? null;
}
