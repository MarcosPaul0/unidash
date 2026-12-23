import { Injectable } from '@nestjs/common';
import type { TeacherTechnicalScientificProductionsData } from '@/domain/entities/teacher-technical-scientific-productions-data';
import { joinList } from '../../course-assistant/years';
import { TeacherCoursesRepository } from '../../repositories/teacher-courses-repository';
import { TeacherTechnicalScientificProductionsDataRepository } from '../../repositories/teacher-technical-scientific-productions-data-repository';
import type { FieldValue, ToolRequest, ToolResult } from '../assistant-tool';
import { findActiveTeacherIds } from './active-teachers';
import { CategoryTool } from './category-tool';
import { sumFields, sumOf } from './fields';

const WINDOW_IN_YEARS = 3;

// Indicador 2.16: metade dos docentes precisa atingir o corte.
const CONCEPT_CUTS = [
  { concept: 5, productions: 9 },
  { concept: 4, productions: 7 },
  { concept: 3, productions: 4 },
  { concept: 2, productions: 1 },
];
const LOWEST_CONCEPT = 1;

export const CONCEPT_ID = 'get_teacher_productions:concept';

type Production = TeacherTechnicalScientificProductionsData;

@Injectable()
export class TeacherProductionsTool extends CategoryTool<Production> {
  readonly name = 'get_teacher_productions';
  readonly description =
    'Scientific productions of all active teachers together: journal articles, congress papers, book chapters, programs, abstracts. Includes the grade calculated for INEP indicator 2.16. No individual teachers.';
  protected readonly category = 'teacher_productions (produção docente)';
  readonly label = 'Produção docente';

  constructor(
    private repository: TeacherTechnicalScientificProductionsDataRepository,
    private teacherCoursesRepository: TeacherCoursesRepository,
  ) {
    super();
  }

  protected async load(courseId: string) {
    const [activeTeachers, productions] = await Promise.all([
      findActiveTeacherIds(this.teacherCoursesRepository, courseId),
      this.repository.findForIndicators(courseId),
    ]);

    return productions.filter(({ teacherId }) => activeTeachers.has(teacherId));
  }

  protected valuesOf(records: Production[]): FieldValue[] {
    return [
      {
        name: 'totalProductions_producoes',
        label: 'Total de produções',
        value: sumOf(records, totalOf),
      },
      ...sumFields(records, {
        periodicals: ['journalArticles_artigos', 'Artigos em periódicos'],
        congress: ['congressPapers_congressos', 'Trabalhos em congressos'],
        booksChapter: ['bookChapters_capitulos', 'Capítulos de livros'],
        programs: ['programs_programas', 'Programas'],
        abstracts: ['abstracts_resumos', 'Resumos'],
      }),
    ];
  }

  /** O conceito olha sempre o ano corrente e os dois anteriores. */
  protected async complete(
    result: ToolResult,
    { all }: { all: Production[] },
    { courseId, currentYear }: ToolRequest,
  ): Promise<ToolResult> {
    const { size: activeTeachers } = await findActiveTeacherIds(
      this.teacherCoursesRepository,
      courseId,
    );

    const windowYears = Array.from(
      { length: WINDOW_IN_YEARS },
      (_, index) => currentYear - WINDOW_IN_YEARS + 1 + index,
    );
    const inWindow = all.filter(({ year }) =>
      windowYears.includes(year),
    );

    if (inWindow.length === 0) {
      return result;
    }

    const totals = new Map<string, number>();
    inWindow.forEach((data) =>
      totals.set(
        data.teacherId,
        (totals.get(data.teacherId) ?? 0) + totalOf(data),
      ),
    );
    const teachersWithAtLeast = (minimum: number) =>
      [...totals.values()].filter((total) => total >= minimum).length;

    const reached = CONCEPT_CUTS.find(
      ({ productions }) =>
        teachersWithAtLeast(productions) * 2 >= activeTeachers,
    );
    const missingYears = windowYears.filter(
      (year) => !inWindow.some((data) => data.year === year),
    );
    const withoutRecords = activeTeachers - totals.size;
    const concept = {
      value: reached?.concept ?? LOWEST_CONCEPT,
      isMinimum: missingYears.length > 0,
    };

    return {
      ...result,
      concept,
      periodValues: [
        {
          period: `${windowYears[0]} to ${currentYear}, the 3-year window of INEP indicator 2.16`,
          periodLabel: `${windowYears[0]} a ${currentYear}`,
          notes: [
            ...(concept.isMinimum
              ? [
                  `No records in ${missingYears.join(', ')}: the calculated grade is a minimum, it can be higher.`,
                ]
              : []),
            ...(withoutRecords > 0
              ? [
                  `${withoutRecords} active teachers have no records in the window and count in the total.`,
                ]
              : []),
          ],
          values: [
            {
              id: CONCEPT_ID,
              name: concept.isMinimum
                ? 'calculatedGradeAtLeast_conceitoPeloMenos'
                : 'calculatedGrade_conceito',
              label: concept.isMinimum
                ? 'Conceito calculado no 2.16 (pelo menos)'
                : 'Conceito calculado no 2.16',
              value: concept.value,
            },
            {
              name: 'activeTeachers_docentesAtivos',
              label: 'Docentes ativos',
              value: activeTeachers,
            },
            // Sem metade dos docentes num corte, zero: não apoia a exigência.
            {
              name: 'teachersAtTheGradeCut',
              label: `Docentes no corte do conceito (${reached?.productions ?? 1} ou mais produções)`,
              value: reached ? teachersWithAtLeast(reached.productions) : 0,
            },
            ...CONCEPT_CUTS.map(({ productions }) => ({
              name: `${productions}OrMore`,
              group: 'teachersByMinimumProductions',
              label: `Docentes com ${productions} ou mais produções`,
              value: teachersWithAtLeast(productions),
            })),
          ],
        },
        ...result.periodValues,
      ],
      limitations: [
        ...result.limitations,
        ...(concept.isMinimum
          ? [
              `Faltam registros de produção em ${joinList(missingYears)}: o conceito pode ser maior.`,
            ]
          : []),
        ...(withoutRecords > 0
          ? [
              `${withoutRecords} docentes ativos não têm registro de ${windowYears[0]} a ${currentYear} e contam no total.`,
            ]
          : []),
      ],
    };
  }
}

function totalOf(data: Production) {
  return (
    data.periodicals +
    data.congress +
    data.booksChapter +
    data.programs +
    data.abstracts
  );
}
