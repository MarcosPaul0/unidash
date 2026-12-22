import { Injectable } from '@nestjs/common';
import { StudentIncomingData } from '@/domain/entities/student-incoming-data';
import { StudentIncomingDataRepository } from '../../repositories/student-incoming-data-repository';
import type { TopicFact, TopicRequirement } from '../assistant-topic';
import {
  COURSE_CHOICE_REASONS,
  ENGLISH_LEVELS,
  PREVIOUS_EDUCATION,
  WORK_EXPECTATIONS,
} from './labels';
import { describeLargest, rank, yearFact } from './topic-facts';
import { YearlyTopic } from './yearly-topic';

type Sources = { answers: StudentIncomingData[] };

@Injectable()
export class IncomingStudentsTopic extends YearlyTopic<Sources> {
  readonly id = 'perfil_ingressante';
  readonly label = 'Perfil do ingressante';
  readonly indicator = null;
  readonly description =
    'perfil dos calouros: inglês, formação anterior, expectativa de trabalho, motivo da escolha do curso';
  readonly criterion = null;
  protected readonly requirements: TopicRequirement[] = [];
  protected readonly fixedLimitations = [
    'Nem todo ingressante responde ao questionário.',
  ];

  constructor(private incomingRepository: StudentIncomingDataRepository) {
    super();
  }

  protected async load(courseId: string) {
    return {
      answers: await this.incomingRepository.findForIndicators(courseId),
    };
  }

  protected factsOf(year: number, { answers }: Sources): TopicFact[] {
    const total = answers.length;
    const describe = <Key extends string>(
      kind: string,
      subject: string,
      labels: Record<Key, string>,
      values: Key[],
    ) => {
      const items = rank(
        (Object.keys(labels) as Key[]).map((key) => ({
          label: labels[key],
          count: values.filter((value) => value === key).length,
        })),
      );

      return items.length > 0
        ? [
            yearFact(
              kind,
              year,
              total,
              `Em ${year}, ${subject}: ${describeLargest(items)}`,
            ),
          ]
        : [];
    };

    return [
      yearFact(
        'answers',
        year,
        total,
        `Em ${year} houve ${total} questionários de ingressantes respondidos`,
      ),
      ...describe(
        'english',
        'nível de inglês dos ingressantes',
        ENGLISH_LEVELS,
        answers.map((data) => data.englishProficiencyLevel),
      ),
      ...describe(
        'education',
        'formação anterior mais comum',
        PREVIOUS_EDUCATION,
        answers.map((data) => data.currentEducation),
      ),
      ...describe(
        'work',
        'expectativa de trabalho mais comum',
        WORK_EXPECTATIONS,
        answers.map((data) => data.workExpectation),
      ),
      ...describe(
        'reasons',
        'motivos mais citados para escolher o curso',
        COURSE_CHOICE_REASONS,
        answers.flatMap((data) =>
          data.studentCourseChoiceReasonData.map(
            (reason) => reason.choiceReason,
          ),
        ),
      ),
    ];
  }
}
