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
    'Active (enrolled) students counted in each semester, split by the year they entered the course (ingress year). The filters apply to the semester of the count, not to the year of entry. Without a year, only the most recent count has the split.';
  protected readonly category =
    'active_students (alunos ativos). Each record is a snapshot; the newest one is the current situation';
  readonly label = 'Alunos ativos';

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

  /** Uma foto não se soma com outra. */
  protected summarize() {
    return [];
  }

  protected valuesOf([record]: CourseActiveStudentsData[]): FieldValue[] {
    return [
      {
        name: 'totalActiveStudents_alunosAtivos',
        isNotAdditive: true,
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
    { courseId, filters }: ToolRequest,
  ): Promise<ToolResult> {
    const latest = latestActiveStudents(all);

    const hasLatest = latest !== null && used.includes(latest);
    const asksPeriod = Boolean(filters.yearFrom ?? filters.yearTo);
    const records = result.records.map((record, index) => ({
      ...record,
      // Ingressos de contagens antigas se passam por atuais; o total basta para comparar.
      values:
        asksPeriod || (hasLatest && index === 0)
          ? record.values
          : record.values.filter(({ group }) => !group),
      snapshot:
        hasLatest && index === 0
          ? ('most recent' as const)
          : ('past, not the current situation' as const),
    }));

    // Os docentes são os de hoje: só combinam com a contagem mais recente.
    if (!hasLatest) {
      return { ...result, records };
    }

    const { size: activeTeachers } = await findActiveTeacherIds(
      this.teacherCoursesRepository,
      courseId,
    );

    return {
      ...result,
      records,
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
                    isNotAdditive: true,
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
