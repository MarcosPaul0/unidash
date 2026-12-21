import { StudentAffinityByDisciplineDataRepository } from '@/domain/application/repositories/student-affinity-by-discipline-data-repository';
import { StudentAffinityByDisciplineData } from '@/domain/entities/student-affinity-by-discipline-data';

export class InMemoryStudentAffinityByDisciplineDataRepository
  implements StudentAffinityByDisciplineDataRepository
{
  public items: StudentAffinityByDisciplineData[] = [];

  async createMany(data: StudentAffinityByDisciplineData[]): Promise<void> {
    this.items.push(...data);
  }
}
