import { Injectable } from '@nestjs/common';
import type { CourseRegistrationLockData } from '@/domain/entities/course-registration-lock-data';
import { CourseRegistrationLockDataRepository } from '../../repositories/course-registration-lock-data-repository';
import type { FieldValue } from '../assistant-tool';
import { CategoryTool } from './category-tool';
import { sumFields, sumOf } from './fields';

@Injectable()
export class RegistrationLocksTool extends CategoryTool<CourseRegistrationLockData> {
  readonly name = 'get_registration_locks';
  readonly description =
    'Registration locks (trancamentos de matrícula): total and by reason.';
  protected readonly category = 'registration_locks (trancamentos de matrícula)';
  protected readonly label = 'Trancamentos de matrícula';

  constructor(private repository: CourseRegistrationLockDataRepository) {
    super();
  }

  protected load(courseId: string) {
    return this.repository.findForIndicators(courseId);
  }

  protected valuesOf(records: CourseRegistrationLockData[]): FieldValue[] {
    const byReason = sumFields(
      records,
      {
        difficultyInDiscipline: [
          'difficultyInDiscipline',
          'Dificuldade na disciplina',
        ],
        workload: ['excessiveWorkload', 'Carga horária excessiva'],
        teacherMethodology: ['teacherMethodology', 'Metodologia do docente'],
        incompatibilityWithWork: [
          'incompatibilityWithWork',
          'Incompatibilidade com o trabalho',
        ],
        lossOfInterest: ['lossOfInterest', 'Perda de interesse'],
        other: ['otherReasons', 'Outros motivos'],
      },
      'locksByReason',
    );

    return [
      {
        name: 'totalLocks_trancamentos',
        label: 'Total de trancamentos',
        value: sumOf(byReason, ({ value }) => Number(value)),
      },
      ...byReason,
    ];
  }
}
