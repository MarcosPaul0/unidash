import { Injectable } from '@nestjs/common';
import type { CourseTeacherWorkloadData } from '@/domain/entities/course-teacher-workload-data';
import { CourseTeacherWorkloadDataRepository } from '../../repositories/course-teacher-workload-data-repository';
import type { FieldValue } from '../assistant-tool';
import { CategoryTool } from './category-tool';
import { ratio, sumOf } from './fields';

@Injectable()
export class TeacherWorkloadTool extends CategoryTool<CourseTeacherWorkloadData> {
  readonly name = 'get_teacher_workload';
  readonly description =
    'Teaching hours (carga horária) of all teachers together: total, number of teachers and average.';
  protected readonly category = 'teacher_workload (carga horária docente)';
  readonly label = 'Carga horária docente';

  constructor(private repository: CourseTeacherWorkloadDataRepository) {
    super();
  }

  protected load(courseId: string) {
    return this.repository.findForIndicators(courseId);
  }

  protected valuesOf(records: CourseTeacherWorkloadData[]): FieldValue[] {
    const hours = sumOf(records, (data) => data.workloadInHours);
    const teachers = new Set(records.map(({ teacherId }) => teacherId)).size;

    return [
      {
        name: 'totalHours_cargaHoraria',
        label: 'Carga horária total',
        value: hours,
        unit: 'horas',
      },
      {
        name: 'teachers_docentes',
        isNotAdditive: true,
        label: 'Docentes com carga horária',
        value: teachers,
      },
      {
        name: 'averageHoursPerTeacher',
        isNotAdditive: true,
        label: 'Média por docente',
        value: ratio(hours, teachers),
        unit: 'horas',
      },
    ];
  }
}
