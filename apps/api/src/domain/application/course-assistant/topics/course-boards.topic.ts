import { Injectable } from '@nestjs/common';
import { CourseCoordinationData } from '@/domain/entities/course-coordination-data';
import { CourseCoordinationDataRepository } from '../../repositories/course-coordination-data-repository';
import type { TopicFact } from '../assistant-topic';
import { joinList } from '../years';
import { sumOf, yearFact } from './topic-facts';
import { type ExtraFactsContext, YearlyTopic } from './yearly-topic';

type Sources = { coordination: CourseCoordinationData[] };

@Injectable()
export class CourseBoardsTopic extends YearlyTopic<Sources> {
  readonly id = 'nde_colegiado';
  readonly label = 'NDE e colegiado';
  readonly indicator = '2.1 e 2.12';
  readonly description =
    'indicadores 2.1 e 2.12; reuniões do NDE e do colegiado (conselho) de curso';
  readonly criterion =
    'O NDE tem no mínimo 5 docentes, com regime de trabalho e titulação mínimos, e atua na atualização do PPC. O colegiado é representativo, reúne-se com periodicidade, registra decisões e avalia o próprio desempenho.';
  protected readonly requirements = [
    {
      text: 'atuação do NDE no acompanhamento do PPC',
      supportedBy: ['nde', 'ndeSemesters'],
    },
    { text: 'colegiado institucionalizado', supportedBy: ['council'] },
    { text: 'reuniões periódicas do colegiado', supportedBy: ['council'] },
    { text: 'NDE com no mínimo 5 docentes', supportedBy: [] },
    { text: 'regime de trabalho do NDE', supportedBy: [] },
    { text: 'titulação do NDE', supportedBy: [] },
    { text: 'coordenador como integrante do NDE', supportedBy: [] },
    { text: 'representatividade do colegiado', supportedBy: [] },
    { text: 'registro das reuniões e decisões', supportedBy: [] },
    { text: 'fluxo de encaminhamento das decisões', supportedBy: [] },
    { text: 'sistema de suporte ao colegiado', supportedBy: [] },
    { text: 'avaliação do desempenho do colegiado', supportedBy: [] },
  ];
  protected readonly fixedLimitations = [
    'O registro de uma reunião não mostra a pauta.',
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
    const nde = sumOf(coordination, (data) => data.meetingsByNde);
    const council = sumOf(coordination, (data) => data.meetingsByCourseCouncil);

    return [
      yearFact('nde', year, nde, `Em ${year} houve ${nde} reuniões do NDE`),
      yearFact(
        'council',
        year,
        council,
        `Em ${year} houve ${council} reuniões do conselho de curso`,
      ),
    ];
  }

  protected async extraFacts({
    years,
    sources: { coordination },
  }: ExtraFactsContext<Sources>): Promise<TopicFact[]> {
    if (coordination.length === 0) {
      return [];
    }

    const withMeeting = coordination.filter((data) => data.meetingsByNde > 0);
    const period = joinList([...years].reverse());

    return [
      {
        id: 'ndeSemesters',
        kind: 'ndeSemesters',
        value: withMeeting.length,
        period,
        text: `O NDE se reuniu em ${withMeeting.length} dos ${coordination.length} semestres registrados em ${period}`,
      },
    ];
  }
}
