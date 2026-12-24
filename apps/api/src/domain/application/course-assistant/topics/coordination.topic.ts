import { Injectable } from '@nestjs/common';
import { CourseCoordinationData } from '@/domain/entities/course-coordination-data';
import { CourseCoordinationDataRepository } from '../../repositories/course-coordination-data-repository';
import type { TopicFact } from '../assistant-topic';
import { sumOf, yearFact } from './topic-facts';
import { YearlyTopic } from './yearly-topic';

type Sources = { coordination: CourseCoordinationData[] };

@Injectable()
export class CoordinationTopic extends YearlyTopic<Sources> {
  readonly id = 'coordenacao';
  readonly label = 'Coordenação do curso';
  readonly indicator = '2.3';
  readonly description =
    'indicador 2.3; atuação do coordenador: atendimentos, ações, planos de ação';
  readonly criterion =
    'A atuação do coordenador está de acordo com o PPC, atende à demanda, tem representatividade nos colegiados superiores, segue um plano de ação documentado, dispõe de indicadores públicos de desempenho e favorece a integração do corpo docente.';
  protected readonly requirements = [
    { text: 'atendimento à demanda', supportedBy: ['requests', 'actions'] },
    {
      text: 'representatividade nos colegiados superiores',
      supportedBy: ['boardMeetings'],
    },
    { text: 'plano de ação documentado', supportedBy: ['actionPlans'] },
    { text: 'atuação de acordo com o PPC', supportedBy: [] },
    {
      text: 'indicadores públicos de desempenho da coordenação',
      supportedBy: [],
    },
    { text: 'integração do corpo docente', supportedBy: [] },
  ];
  protected readonly fixedLimitations = [
    'O conteúdo dos planos de ação não é analisado.',
  ];

  constructor(
    private coordinationRepository: CourseCoordinationDataRepository,
  ) {
    super();
  }

  protected async load(courseId: string) {
    return {
      coordination:
        await this.coordinationRepository.findForIndicators(courseId),
    };
  }

  protected factsOf(year: number, { coordination }: Sources): TopicFact[] {
    const requests = sumOf(
      coordination,
      (data) => data.servicesRequestsBySystem + data.servicesRequestsByEmail,
    );
    const actions = sumOf(
      coordination,
      (data) => data.resolutionActions + data.administrativeDecisionActions,
    );
    const boardMeetings = sumOf(
      coordination,
      (data) =>
        data.meetingsByBoardOfDirectors + data.meetingsByUndergraduateChamber,
    );
    const withPlan = coordination.filter(
      (data) =>
        data.academicActionPlans?.trim() ||
        data.administrativeActionPlans?.trim(),
    ).length;

    return [
      yearFact(
        'requests',
        year,
        requests,
        `Em ${year} a coordenação registrou ${requests} atendimentos`,
      ),
      yearFact(
        'actions',
        year,
        actions,
        `Em ${year} a coordenação registrou ${actions} resoluções e decisões administrativas`,
      ),
      yearFact(
        'boardMeetings',
        year,
        boardMeetings,
        `Em ${year} houve ${boardMeetings} reuniões da diretoria e da câmara de graduação`,
      ),
      yearFact(
        'actionPlans',
        year,
        withPlan,
        `Em ${year} há plano de ação em ${withPlan} dos ${coordination.length} semestres registrados`,
      ),
    ];
  }
}
