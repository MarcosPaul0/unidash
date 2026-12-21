import { StudentCourseChoiceReasonDataRepository } from '@/domain/application/repositories/student-course-choice-reason-data-repository';
import { StudentCourseChoiceReasonData } from '@/domain/entities/student-course-choice-reason-data';
import { StudentCourseChoiceReason } from '@/domain/entities/student-course-choice-reason';

export class InMemoryStudentCourseChoiceReasonDataRepository implements StudentCourseChoiceReasonDataRepository {
  public items: StudentCourseChoiceReasonData[] = [];
  public options: StudentCourseChoiceReason[] = [];

  async createMany(data: StudentCourseChoiceReasonData[]): Promise<void> {
    this.items.push(...data);
  }

  async findCourseChoiceReasonById(id: string): Promise<StudentCourseChoiceReason | null> {
    return this.options.find((option) => option.id.toString() === id) ?? null;
  }
}
