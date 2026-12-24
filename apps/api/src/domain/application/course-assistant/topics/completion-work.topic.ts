import { Injectable } from '@nestjs/common';
import { CourseCompletionWorkData } from '@/domain/entities/course-completion-work-data';
import { CourseCompletionWorkDataRepository } from '../../repositories/course-completion-work-data-repository';
import type { TopicFact } from '../assistant-topic';
import { sumOf, yearFact } from './topic-facts';
import { YearlyTopic } from './yearly-topic';

type Sources = { works: CourseCompletionWorkData[] };

@Injectable()
export class CompletionWorkTopic extends YearlyTopic<Sources> {
  readonly id = 'tcc';
  readonly label = 'Trabalho de conclusão de curso';
  readonly indicator = '1.11';
  readonly description =
    'indicador 1.11; trabalho de conclusão de curso (TCC): matrículas, defesas, abandonos';
  readonly criterion =
    'O TCC está institucionalizado e considera carga horária, formas de apresentação, orientação e coordenação, manuais atualizados e repositório institucional.';
  protected readonly requirements = [
    { text: 'TCC institucionalizado', supportedBy: ['enrollments'] },
    { text: 'formas de apresentação', supportedBy: ['defenses'] },
    { text: 'carga horária', supportedBy: [] },
    { text: 'orientação e coordenação', supportedBy: [] },
    { text: 'manuais de apoio', supportedBy: [] },
    { text: 'repositório institucional', supportedBy: [] },
  ];
  protected readonly fixedLimitations = [
    'As orientações por docente não são usadas nesta resposta.',
  ];

  constructor(
    private completionWorkRepository: CourseCompletionWorkDataRepository,
  ) {
    super();
  }

  protected async load(courseId: string) {
    return {
      works: await this.completionWorkRepository.findForIndicators(courseId),
    };
  }

  protected factsOf(year: number, { works }: Sources): TopicFact[] {
    const enrollments = sumOf(works, (data) => data.enrollments);
    const defenses = sumOf(works, (data) => data.defenses);
    const abandonments = sumOf(works, (data) => data.abandonments);

    return [
      yearFact(
        'enrollments',
        year,
        enrollments,
        `Em ${year} houve ${enrollments} matrículas em TCC`,
      ),
      yearFact(
        'defenses',
        year,
        defenses,
        `Em ${year} houve ${defenses} defesas de TCC`,
      ),
      yearFact(
        'abandonments',
        year,
        abandonments,
        `Em ${year} houve ${abandonments} abandonos de TCC`,
      ),
    ];
  }
}
