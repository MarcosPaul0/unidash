import { Injectable } from '@nestjs/common';
import type { CourseCoordinationData } from '@/domain/entities/course-coordination-data';
import { CourseCoordinationDataRepository } from '../../repositories/course-coordination-data-repository';
import type { FieldValue, ToolResult } from '../assistant-tool';
import { CategoryTool } from './category-tool';
import { sumFields } from './fields';

@Injectable()
export class CoordinationTool extends CategoryTool<CourseCoordinationData> {
  readonly name = 'get_coordination';
  readonly description =
    'Course coordination: service requests, actions, action plans, and meetings of the NDE, course council (colegiado) and higher boards.';
  protected readonly category = 'coordination (coordenação, NDE e colegiado)';
  readonly label = 'Coordenação, NDE e colegiado';

  constructor(private repository: CourseCoordinationDataRepository) {
    super();
  }

  protected load(courseId: string) {
    return this.repository.findForIndicators(courseId);
  }

  protected valuesOf(records: CourseCoordinationData[]): FieldValue[] {
    const withPlan = records.filter(hasActionPlan).length;

    return [
      ...sumFields(records, {
        servicesRequestsBySystem: [
          'serviceRequestsBySystem_atendimentos',
          'Atendimentos pelo sistema',
        ],
        servicesRequestsByEmail: [
          'serviceRequestsByEmail_atendimentos',
          'Atendimentos por e-mail',
        ],
        resolutionActions: ['resolutionActions_resolucoes', 'Resoluções'],
        administrativeDecisionActions: [
          'administrativeDecisions',
          'Decisões administrativas',
        ],
        meetingsByNde: ['ndeMeetings', 'Reuniões do NDE'],
        meetingsByCourseCouncil: [
          'courseCouncilMeetings_colegiado',
          'Reuniões do colegiado',
        ],
        meetingsByBoardOfDirectors: [
          'boardOfDirectorsMeetings',
          'Reuniões da diretoria',
        ],
        meetingsByUndergraduateChamber: [
          'undergraduateChamberMeetings',
          'Reuniões da câmara de graduação',
        ],
      }),
      // Só se existe: o texto do plano não sai daqui.
      {
        name: 'hasActionPlan_planoDeAcao',
        label: 'Tem plano de ação',
        value: withPlan > 0,
      },
      {
        name: 'semestersWithActionPlan',
        label: 'Semestres com plano de ação',
        value: withPlan,
      },
    ];
  }

  protected complete(
    result: ToolResult,
    { used }: { used: CourseCoordinationData[] },
  ): ToolResult {
    if (used.length === 0) {
      return result;
    }

    const years = used.map(({ year }) => year);
    const [first, last] = [Math.min(...years), Math.max(...years)];
    const [
      period = {
        period: first === last ? `all of ${first}` : `${first} to ${last}`,
        periodLabel:
          first === last ? `Todo o ano de ${first}` : `${first} a ${last}`,
        values: [],
      },
    ] = result.periodValues;

    return {
      ...result,
      periodValues: [
        {
          ...period,
          values: [
            ...period.values,
            {
              name: 'semestersWithNdeMeetings',
              label: 'Semestres com reunião do NDE',
              value: used.filter((data) => data.meetingsByNde > 0).length,
            },
            {
              name: 'semestersWithRecords',
              label: 'Semestres registrados',
              value: used.length,
            },
          ],
        },
      ],
    };
  }
}

function hasActionPlan(data: CourseCoordinationData) {
  return Boolean(
    data.academicActionPlans?.trim() || data.administrativeActionPlans?.trim(),
  );
}
