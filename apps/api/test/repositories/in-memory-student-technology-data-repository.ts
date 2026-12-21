import { StudentTechnologyDataRepository } from '@/domain/application/repositories/student-technology-data-repository';
import { StudentTechnologyData } from '@/domain/entities/student-technology-data';
import { StudentTechnology } from '@/domain/entities/student-technology';

export class InMemoryStudentTechnologyDataRepository implements StudentTechnologyDataRepository {
  public items: StudentTechnologyData[] = [];
  public options: StudentTechnology[] = [];

  async createMany(data: StudentTechnologyData[]): Promise<void> {
    this.items.push(...data);
  }

  async findTechnologyById(id: string): Promise<StudentTechnology | null> {
    return this.options.find((option) => option.id.toString() === id) ?? null;
  }
}
