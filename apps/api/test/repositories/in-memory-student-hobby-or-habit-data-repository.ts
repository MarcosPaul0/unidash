import { StudentHobbyOrHabitDataRepository } from '@/domain/application/repositories/student-hobby-or-habit-data-repository';
import { StudentHobbyOrHabitData } from '@/domain/entities/student-hobby-or-habit-data';
import { StudentHobbyOrHabit } from '@/domain/entities/student-hobby-or-habit';

export class InMemoryStudentHobbyOrHabitDataRepository implements StudentHobbyOrHabitDataRepository {
  public items: StudentHobbyOrHabitData[] = [];
  public options: StudentHobbyOrHabit[] = [];

  async createMany(data: StudentHobbyOrHabitData[]): Promise<void> {
    this.items.push(...data);
  }

  async findHobbyOrHabitById(id: string): Promise<StudentHobbyOrHabit | null> {
    return this.options.find((option) => option.id.toString() === id) ?? null;
  }
}
