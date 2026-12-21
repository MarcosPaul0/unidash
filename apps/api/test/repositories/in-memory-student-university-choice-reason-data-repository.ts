import { StudentUniversityChoiceReasonDataRepository } from '@/domain/application/repositories/student-university-choice-reason-data-repository';
import { StudentUniversityChoiceReasonData } from '@/domain/entities/student-university-choice-reason-data';
import { StudentUniversityChoiceReason } from '@/domain/entities/student-university-choice-reason';

export class InMemoryStudentUniversityChoiceReasonDataRepository implements StudentUniversityChoiceReasonDataRepository {
  public items: StudentUniversityChoiceReasonData[] = [];
  public options: StudentUniversityChoiceReason[] = [];

  async createMany(data: StudentUniversityChoiceReasonData[]): Promise<void> {
    this.items.push(...data);
  }

  async findUniversityChoiceReasonById(id: string): Promise<StudentUniversityChoiceReason | null> {
    return this.options.find((option) => option.id.toString() === id) ?? null;
  }
}
