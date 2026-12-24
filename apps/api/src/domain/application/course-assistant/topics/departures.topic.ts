import { Injectable } from '@nestjs/common';
import { CourseActiveStudentsData } from '@/domain/entities/course-active-students-data';
import { CourseDepartureData } from '@/domain/entities/course-departure-data';
import { CourseRegistrationLockData } from '@/domain/entities/course-registration-lock-data';
import { CourseDepartureDataRepository } from '../../repositories/course-departure-data-repository';
import { CourseActiveStudentsDataRepository } from '../../repositories/course-active-students-data-repository';
import { CourseRegistrationLockDataRepository } from '../../repositories/course-registration-lock-data-repository';
import type { TopicFact, TopicRequirement } from '../assistant-topic';
import {
  askedIngressFacts,
  ingressFacts,
  latestActiveStudents,
} from './active-students';
import { sumOf, yearFact } from './topic-facts';
import { type ExtraFactsContext, YearlyTopic } from './yearly-topic';

type Sources = {
  departures: CourseDepartureData[];
  activeStudents: CourseActiveStudentsData[];
  locks: CourseRegistrationLockData[];
};

@Injectable()
export class DeparturesTopic extends YearlyTopic<Sources> {
  readonly id = 'evasao_formados';
  readonly label = 'Evasão e formados';
  readonly indicator = null;
  readonly description =
    'evasão, abandono do curso, formados, alunos ativos e seu ano de ingresso, aluno ativo mais antigo, trancamentos';
  readonly criterion = null;
  protected readonly requirements: TopicRequirement[] = [];

  constructor(
    private departureRepository: CourseDepartureDataRepository,
    private activeStudentsRepository: CourseActiveStudentsDataRepository,
    private registrationLockRepository: CourseRegistrationLockDataRepository,
  ) {
    super();
  }

  protected async load(courseId: string) {
    const [departures, activeStudents, locks] = await Promise.all([
      this.departureRepository.findForIndicators(courseId),
      this.activeStudentsRepository.findForIndicators(courseId),
      this.registrationLockRepository.findForIndicators(courseId),
    ]);

    return { departures, activeStudents, locks };
  }

  protected factsOf(
    year: number,
    { departures, activeStudents, locks }: Sources,
  ): TopicFact[] {
    const facts: TopicFact[] = [];
    const exits = sumOf(departures, (data) => data.dropoutTotal);
    const latest = latestActiveStudents(activeStudents);
    const actives = latest?.total;

    if (departures.length > 0) {
      const completed = sumOf(departures, (data) => data.completed);

      facts.push(
        yearFact(
          'completed',
          year,
          completed,
          `Em ${year} houve ${completed} formados`,
        ),
        yearFact(
          'exits',
          year,
          exits,
          `Em ${year} houve ${exits} saídas sem conclusão, somando abandonos, desistências e remoções`,
        ),
      );
    }

    if (departures.length > 0 && actives) {
      const rate = Math.round((exits / actives) * 100);

      facts.push(
        yearFact(
          'dropoutRate',
          year,
          rate,
          `Em ${year} a taxa de evasão foi de ${rate}%`,
        ),
      );
    }

    if (latest && actives !== undefined) {
      facts.push(
        yearFact(
          'actives',
          year,
          actives,
          `Em ${year} havia ${actives} alunos ativos`,
        ),
        ...ingressFacts(latest),
      );
    }

    if (locks.length > 0) {
      const total = sumOf(
        locks,
        (data) =>
          data.difficultyInDiscipline +
          data.workload +
          data.teacherMethodology +
          data.incompatibilityWithWork +
          data.lossOfInterest +
          data.other,
      );

      facts.push(
        yearFact(
          'locks',
          year,
          total,
          `Em ${year} houve ${total} trancamentos de matrícula`,
        ),
      );
    }

    return facts;
  }

  protected async extraFacts({
    request: { courseId, askedYears },
  }: ExtraFactsContext<Sources>): Promise<TopicFact[]> {
    // Todos os registros: o ano citado pode ser só o de ingresso.
    const records =
      askedYears.length > 0
        ? await this.activeStudentsRepository.findForIndicators(courseId)
        : [];

    return askedIngressFacts(records, askedYears);
  }
}
