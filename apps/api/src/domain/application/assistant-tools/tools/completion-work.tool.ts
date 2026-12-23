import { Injectable } from '@nestjs/common';
import type { CourseCompletionWorkData } from '@/domain/entities/course-completion-work-data';
import { CourseCompletionWorkDataRepository } from '../../repositories/course-completion-work-data-repository';
import type { FieldValue } from '../assistant-tool';
import { CategoryTool, sumOf } from './category-tool';

@Injectable()
export class CompletionWorkTool extends CategoryTool<CourseCompletionWorkData> {
  readonly name = 'get_completion_work';
  readonly description =
    'Completion work (TCC): enrollments, defenses and abandonments.';
  protected readonly category = 'completion_work (TCC)';
  protected readonly label = 'Trabalho de conclusão de curso';

  constructor(private repository: CourseCompletionWorkDataRepository) {
    super();
  }

  protected load(courseId: string) {
    return this.repository.findForIndicators(courseId);
  }

  protected valuesOf(records: CourseCompletionWorkData[]): FieldValue[] {
    return [
      {
        name: 'tccEnrollments_matriculas',
        label: 'Matrículas em TCC',
        value: sumOf(records, ({ enrollments }) => enrollments),
      },
      {
        name: 'tccDefenses_defesas',
        label: 'Defesas de TCC',
        value: sumOf(records, ({ defenses }) => defenses),
      },
      {
        name: 'tccAbandonments_abandonos',
        label: 'Abandonos de TCC',
        value: sumOf(records, ({ abandonments }) => abandonments),
      },
    ];
  }
}
