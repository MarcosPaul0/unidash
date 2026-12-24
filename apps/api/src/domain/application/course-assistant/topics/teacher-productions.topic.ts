import { Injectable } from '@nestjs/common';
import { TeacherCoursesRepository } from '../../repositories/teacher-courses-repository';
import { TeacherTechnicalScientificProductionsDataRepository } from '../../repositories/teacher-technical-scientific-productions-data-repository';
import {
  AssistantTopic,
  CollectEvidenceRequest,
  TopicEvidence,
  TopicFact,
} from '../assistant-topic';
import { joinList } from '../years';

const WINDOW_IN_YEARS = 3;

// Indicador 2.16: metade dos docentes precisa atingir o corte.
const CONCEPT_CUTS = [
  { concept: 5, productions: 9 },
  { concept: 4, productions: 7 },
  { concept: 3, productions: 4 },
  { concept: 2, productions: 1 },
];
const LOWEST_CONCEPT = 1;

@Injectable()
export class TeacherProductionsTopic extends AssistantTopic {
  readonly id = 'producao_docente';
  readonly label = 'Produção docente';
  readonly indicator = '2.16';
  readonly description =
    'indicador 2.16; produção científica dos professores em conjunto: artigos, congressos, livros';
  readonly criterion =
    'Conceito 5: pelo menos 50% dos docentes com no mínimo 9 produções nos últimos 3 anos. Conceito 4: no mínimo 7. Conceito 3: no mínimo 4. Conceito 2: no mínimo 1.';
  protected readonly requirements = [
    {
      text: 'pelo menos metade dos docentes com produção nos últimos 3 anos',
      supportedBy: ['cut'],
    },
  ];

  constructor(
    private productionsRepository: TeacherTechnicalScientificProductionsDataRepository,
    private teacherCoursesRepository: TeacherCoursesRepository,
  ) {
    super();
  }

  async collect({
    courseId,
    askedYears,
    currentYear,
  }: CollectEvidenceRequest): Promise<TopicEvidence> {
    const { teacherCourses } =
      await this.teacherCoursesRepository.findAllByCourseId(courseId);
    const activeTeacherIds = new Set(
      teacherCourses
        .filter((teacherCourse) => teacherCourse.teacher.isActive)
        .map((teacherCourse) => teacherCourse.teacherId),
    );

    const productions = (
      await this.productionsRepository.findForIndicators(courseId)
    )
      .filter((data) => activeTeacherIds.has(data.teacherId))
      .map((data) => ({
        teacherId: data.teacherId,
        year: data.year,
        total:
          data.periodicals +
          data.congress +
          data.booksChapter +
          data.programs +
          data.abstracts,
      }));

    const firstYear = currentYear - WINDOW_IN_YEARS + 1;
    const windowYears = Array.from(
      { length: WINDOW_IN_YEARS },
      (_, index) => firstYear + index,
    );
    const inWindow = productions.filter((data) =>
      windowYears.includes(data.year),
    );

    if (inWindow.length === 0) {
      return this.buildEvidence(
        [],
        [`Não há registros de produção de ${firstYear} a ${currentYear}.`],
      );
    }

    const window = `${firstYear} a ${currentYear}`;
    const activeTeachers = activeTeacherIds.size;
    const totals = new Map<string, number>();
    inWindow.forEach(({ teacherId, total }) =>
      totals.set(teacherId, (totals.get(teacherId) ?? 0) + total),
    );
    const teachersWithAtLeast = (minimum: number) =>
      [...totals.values()].filter((total) => total >= minimum).length;

    const reached = CONCEPT_CUTS.find(
      (cut) => teachersWithAtLeast(cut.productions) * 2 >= activeTeachers,
    );
    const cut = reached?.productions ?? 1;
    const concept = reached?.concept ?? LOWEST_CONCEPT;

    const registeredYears = new Set(productions.map((data) => data.year));
    const missingYears = windowYears.filter(
      (year) => !registeredYears.has(year),
    );
    const isMinimum = missingYears.length > 0;

    const facts: TopicFact[] = [
      {
        id: 'corte',
        kind: 'cut',
        // Sem metade dos docentes em nenhum corte, o fato não apoia a exigência.
        value: reached ? teachersWithAtLeast(cut) : 0,
        period: window,
        text: `${teachersWithAtLeast(cut)} dos ${activeTeachers} docentes ativos têm ${cut} ou mais produções na janela de ${window}`,
      },
      {
        id: 'conceito',
        kind: 'concept',
        value: concept,
        period: window,
        text: `A produção registrada alcança ${isMinimum ? 'pelo menos ' : ''}o conceito ${concept} no indicador 2.16`,
      },
    ];

    if (isMinimum) {
      facts.push({
        id: 'anos_sem_registro',
        kind: 'missingYears',
        value: 0,
        period: window,
        text: `Não há registros de produção em ${joinList(missingYears)}`,
      });
    }

    [...new Set([...windowYears, ...askedYears])]
      .filter((year) => registeredYears.has(year))
      .sort((a, b) => b - a)
      .forEach((year) => {
        const total = productions
          .filter((data) => data.year === year)
          .reduce((sum, data) => sum + data.total, 0);

        facts.push({
          id: `total_${year}`,
          kind: 'total',
          value: total,
          period: String(year),
          text: `Em ${year} os docentes ativos registraram ${total} produções`,
        });
      });

    const teachersWithoutRecord = activeTeachers - totals.size;
    const limitations = askedYears
      .filter((year) => !registeredYears.has(year))
      .map((year) => `Não há registros de ${year}.`);

    if (isMinimum) {
      limitations.push(
        `Faltam registros de produção em ${joinList(missingYears)}: o conceito pode ser maior.`,
      );
    }

    if (teachersWithoutRecord > 0) {
      limitations.push(
        `${teachersWithoutRecord} docentes ativos não têm registro de ${window} e contam no total.`,
      );
    }

    return {
      ...this.buildEvidence(facts, limitations),
      concept: { value: concept, isMinimum },
    };
  }
}
