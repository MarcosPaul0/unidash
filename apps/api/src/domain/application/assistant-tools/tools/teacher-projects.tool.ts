import { Injectable } from '@nestjs/common';
import type { TeacherResearchAndExtensionProjectsData } from '@/domain/entities/teacher-research-and-extension-projects-data';
import { TeacherCoursesRepository } from '../../repositories/teacher-courses-repository';
import { TeacherResearchAndExtensionProjectsDataRepository } from '../../repositories/teacher-research-and-extension-projects-data-repository';
import type { FieldValue } from '../assistant-tool';
import { findActiveTeacherIds } from './active-teachers';
import { CategoryTool } from './category-tool';
import { sumFields } from './fields';

@Injectable()
export class TeacherProjectsTool extends CategoryTool<TeacherResearchAndExtensionProjectsData> {
  readonly name = 'get_teacher_projects';
  readonly description =
    'Research and extension projects of all active teachers together. No individual teachers.';
  protected readonly category = 'teacher_projects (projetos dos docentes)';
  protected readonly label = 'Projetos dos docentes';

  constructor(
    private repository: TeacherResearchAndExtensionProjectsDataRepository,
    private teacherCoursesRepository: TeacherCoursesRepository,
  ) {
    super();
  }

  protected async load(courseId: string) {
    const [activeTeachers, projects] = await Promise.all([
      findActiveTeacherIds(this.teacherCoursesRepository, courseId),
      this.repository.findForIndicators(courseId),
    ]);

    return projects.filter(({ teacherId }) => activeTeachers.has(teacherId));
  }

  protected valuesOf(
    records: TeacherResearchAndExtensionProjectsData[],
  ): FieldValue[] {
    return sumFields(records, {
      researchProjects: ['researchProjects_pesquisa', 'Projetos de pesquisa'],
      extensionProjects: ['extensionProjects_extensao', 'Projetos de extensão'],
    });
  }
}
