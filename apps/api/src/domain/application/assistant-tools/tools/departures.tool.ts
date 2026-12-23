import { Injectable } from '@nestjs/common';
import type { CourseDepartureData } from '@/domain/entities/course-departure-data';
import { CourseActiveStudentsDataRepository } from '../../repositories/course-active-students-data-repository';
import { CourseDepartureDataRepository } from '../../repositories/course-departure-data-repository';
import type { FieldValue, ToolRequest } from '../assistant-tool';
import { latestActiveStudents } from './active-students.tool';
import { CategoryTool, type PeriodRecord } from './category-tool';
import { sumFields, sumOf } from './fields';

interface Source extends PeriodRecord {
  departure: CourseDepartureData;
  /** Do mesmo ano; undefined quando não há contagem. */
  activeStudents?: number;
}

@Injectable()
export class DeparturesTool extends CategoryTool<Source> {
  readonly name = 'get_departures';
  readonly description =
    'Students who finished or left the course: graduates (formados, who completed the course), dropouts (evasão), withdrawals, transfers, removals. Includes the yearly dropout rate.';
  protected readonly category = 'departures (formados e evasão)';
  readonly label = 'Formados e evasão';

  constructor(
    private departuresRepository: CourseDepartureDataRepository,
    private activeStudentsRepository: CourseActiveStudentsDataRepository,
  ) {
    super();
  }

  protected async load(courseId: string): Promise<Source[]> {
    const [departures, activeStudents] = await Promise.all([
      this.departuresRepository.findForIndicators(courseId),
      this.activeStudentsRepository.findForIndicators(courseId),
    ]);

    return departures.map((departure) => ({
      year: departure.year,
      semester: departure.semester,
      departure,
      activeStudents: latestActiveStudents(
        activeStudents.filter(({ year }) => year === departure.year),
      )?.total,
    }));
  }

  protected valuesOf(
    sources: Source[],
    groupBy: ToolRequest['groupBy'],
  ): FieldValue[] {
    const departures = sources.map(({ departure }) => departure);
    const { activeStudents } = sources[0];
    const dropouts = sumOf(departures, ({ dropoutTotal }) => dropoutTotal);

    return [
      ...sumFields(departures, {
        completed: ['graduates_formados', 'Formados'],
        dropoutTotal: [
          'totalDropouts_evasao',
          'Evasão (abandonos, desistências e remoções)',
        ],
        dropouts: ['abandonments_abandonos', 'Abandonos do curso'],
        withdrawals: ['withdrawals_desistencias', 'Desistências'],
        removals: ['removals_remocoes', 'Remoções administrativas'],
        transfers: ['transfers_transferencias', 'Transferências'],
        newExams: ['newEntranceExams_novoVestibular', 'Novo vestibular'],
        maximumDuration: [
          'exceededMaximumDuration_tempoMaximo',
          'Tempo máximo excedido',
        ],
        deaths: ['deaths_falecimentos', 'Falecimentos'],
      }),
      // A taxa é do ano: os alunos ativos não se dividem por semestre.
      ...(groupBy === 'year' && activeStudents
        ? [
            {
              name: 'dropoutRatePercent_taxaDeEvasao',
              isNotAdditive: true,
              label: 'Taxa de evasão',
              value: Math.round((dropouts / activeStudents) * 100),
              unit: '%' as const,
            },
          ]
        : []),
    ];
  }

  protected missingDataOf([{ activeStudents }]: Source[]) {
    return activeStudents
      ? []
      : ['dropout rate: there is no count of active students in this year'];
  }
}
