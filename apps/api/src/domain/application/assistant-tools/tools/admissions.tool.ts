import { Injectable } from '@nestjs/common';
import type { CourseStudentsData } from '@/domain/entities/course-students-data';
import { CourseStudentsDataRepository } from '../../repositories/course-students-data-repository';
import type { FieldValue } from '../assistant-tool';
import { CategoryTool } from './category-tool';
import { ratio, sumFields, sumOf } from './fields';

@Injectable()
export class AdmissionsTool extends CategoryTool<CourseStudentsData> {
  readonly name = 'get_admissions';
  readonly description =
    'Vacancies (vagas), entrance exam subscribers (inscritos), entrants (ingressantes) and candidates per vacancy.';
  protected readonly category = 'admissions (vagas e ingresso)';
  readonly label = 'Vagas e ingresso';

  constructor(private repository: CourseStudentsDataRepository) {
    super();
  }

  protected load(courseId: string) {
    return this.repository.findForIndicators(courseId);
  }

  protected valuesOf(records: CourseStudentsData[]): FieldValue[] {
    const vacancies = sumOf(records, (data) => data.vacancies);
    const subscribers = sumOf(records, (data) => data.subscribers);

    return [
      ...sumFields(records, {
        vacancies: ['vacancies_vagas', 'Vagas'],
        subscribers: ['entranceExamSubscribers_inscritos', 'Inscritos'],
        entrants: ['entrants_ingressantes', 'Ingressantes'],
      }),
      ...(vacancies > 0
        ? [
            {
              name: 'candidatesPerVacancy_inscritosPorVaga',
              isNotAdditive: true,
              label: 'Inscritos por vaga',
              value: ratio(subscribers, vacancies),
            },
          ]
        : []),
    ];
  }
}
