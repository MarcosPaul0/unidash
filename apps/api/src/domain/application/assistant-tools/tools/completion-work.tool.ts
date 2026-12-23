import { Injectable } from '@nestjs/common';
import type { CourseCompletionWorkData } from '@/domain/entities/course-completion-work-data';
import { CourseCompletionWorkDataRepository } from '../../repositories/course-completion-work-data-repository';
import type { FieldValue } from '../assistant-tool';
import { CategoryTool } from './category-tool';
import { sumFields } from './fields';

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
    return sumFields(records, {
      enrollments: ['tccEnrollments_matriculas', 'Matrículas em TCC'],
      defenses: ['tccDefenses_defesas', 'Defesas de TCC'],
      abandonments: ['tccAbandonments_abandonos', 'Abandonos de TCC'],
    });
  }
}
