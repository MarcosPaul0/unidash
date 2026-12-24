import { Injectable } from '@nestjs/common';
import type { CourseInternshipData } from '@/domain/entities/course-internship-data';
import { CourseInternshipDataRepository } from '../../repositories/course-internship-data-repository';
import type { FieldValue } from '../assistant-tool';
import { CategoryTool } from './category-tool';
import { countFields, ratio, sumOf } from './fields';

@Injectable()
export class InternshipsTool extends CategoryTool<CourseInternshipData> {
  readonly name = 'get_internships';
  readonly description =
    'Internships (estágios): count, distinct advisors, average duration in days, employment type.';
  protected readonly category = 'internships (estágios)';
  readonly label = 'Estágios';

  constructor(private repository: CourseInternshipDataRepository) {
    super();
  }

  protected load(courseId: string) {
    return this.repository.findForIndicators(courseId);
  }

  protected valuesOf(records: CourseInternshipData[]): FieldValue[] {
    const total = records.length;
    const advisors = new Set(records.map(({ advisorId }) => advisorId)).size;

    return [
      { name: 'internships_estagios', label: 'Estágios', value: total },
      {
        name: 'distinctAdvisors_orientadores',
        isNotAdditive: true,
        label: 'Orientadores distintos',
        value: advisors,
      },
      {
        name: 'internshipsPerAdvisor',
        isNotAdditive: true,
        label: 'Estágios por orientador',
        value: ratio(total, advisors),
      },
      {
        name: 'averageDurationInDays_duracaoMedia',
        isNotAdditive: true,
        label: 'Duração média',
        value: Math.round(
          sumOf(records, (data) => data.conclusionTimeInDays) / total,
        ),
        unit: 'dias',
      },
      ...countFields(
        records.map(({ employmentType }) => employmentType),
        {
          internship: ['internshipContract', 'estágio'],
          employmentContract: ['employmentContract_CLT', 'CLT'],
          independentContractor: ['independentContractor_PJ', 'PJ'],
        },
        'byEmploymentType',
        'Vínculo',
      ),
    ];
  }
}
